/**
 * Integration tests for the admin router against an in-memory replica set
 * (never Atlas), set up by src/test/test-db.ts.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { TRPCContext } from "@/services/trpc/init";
import { startTestDb, stopTestDb } from "@/test/test-db";

let root: typeof import("@/services/trpc/root");
let mongo: typeof import("@/lib/db");

const contextFor = (role: "admin" | "user" | null) =>
  ({
    headers: new Headers(),
    session: role
      ? { user: { id: `${role}-1`, role, name: role, email: `${role}@test.dev` }, session: {} }
      : null,
  }) as unknown as TRPCContext;

const asAdmin = () => root.createCaller(contextFor("admin"));

const reactCategory = {
  name: "React",
  slug: "react",
  description: "Components and hooks",
  icon: "code",
  color: "sw-10",
  isPublished: true,
} as const;

const row = (prompt: string, extra: Record<string, unknown> = {}) => ({
  type: "single",
  prompt,
  options: ["A", "B", "C"],
  correct: [1],
  explanation: "Because B is the answer.",
  difficulty: "easy",
  ...extra,
});

beforeAll(async () => {
  ({ mongo, root } = await startTestDb());
}, 120_000);

afterAll(stopTestDb);

beforeEach(async () => {
  await mongo.db.collection("questions").deleteMany({});
  await mongo.db.collection("categories").deleteMany({});
});

describe("access", () => {
  it("rejects guests with UNAUTHORIZED", async () => {
    await expect(root.createCaller(contextFor(null)).admin.categories.list()).rejects.toMatchObject(
      {
        code: "UNAUTHORIZED",
      }
    );
  });

  it("rejects non-admins with FORBIDDEN", async () => {
    await expect(
      root.createCaller(contextFor("user")).admin.questions.list({})
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("categories", () => {
  it("creates, counts, reorders and refuses a duplicate slug", async () => {
    const api = asAdmin();
    const react = await api.admin.categories.create(reactCategory);
    const css = await api.admin.categories.create({ ...reactCategory, name: "CSS", slug: "css" });

    expect([react.order, css.order]).toEqual([0, 1]);

    await api.admin.categories.move({ id: css.id, direction: "up" });
    expect((await api.admin.categories.list()).map((c) => c.slug)).toEqual(["css", "react"]);

    await expect(api.admin.categories.create(reactCategory)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("refuses to delete a category that has questions", async () => {
    const api = asAdmin();

    await api.admin.categories.create(reactCategory);
    await api.admin.questions.importCommit({
      file: { version: 1, category: "react", questions: [row("What is a component?")] },
    });

    const [react] = await api.admin.categories.list();

    expect(react.counts).toMatchObject({ draft: 1, total: 1 });
    await expect(api.admin.categories.delete({ id: react.id })).rejects.toMatchObject({
      code: "PRECONDITION_FAILED",
    });
  });
});

describe("questions", () => {
  it("creates, refuses a duplicate, filters and publishes", async () => {
    const api = asAdmin();
    const react = await api.admin.categories.create(reactCategory);
    const input = {
      categoryId: react.id,
      type: "multiple" as const,
      prompt: "Which of these are React hooks?",
      options: [
        { id: "o1", text: "useState" },
        { id: "o2", text: "useMemo" },
        { id: "o3", text: "render" },
      ],
      correctOptionIds: ["o1", "o2"],
      explanation: "Hooks are functions whose name starts with use.",
      difficulty: "medium" as const,
      tags: ["hooks"],
    };
    const created = await api.admin.questions.create(input);

    expect(created).toMatchObject({ status: "draft", authorId: "admin-1" });
    await expect(
      api.admin.questions.create({ ...input, prompt: "  which of these are REACT hooks? " })
    ).rejects.toMatchObject({ code: "CONFLICT" });

    expect((await api.admin.questions.list({ q: "hooks" })).total).toBe(1);
    expect((await api.admin.questions.list({ tag: "jsx" })).total).toBe(0);

    await api.admin.questions.setStatus({ ids: [created.id], status: "published" });
    expect((await api.admin.questions.list({ status: "published" })).total).toBe(1);
  });

  it("only deletes questions nobody has answered", async () => {
    const api = asAdmin();

    await api.admin.categories.create(reactCategory);
    await api.admin.questions.importCommit({
      file: { version: 1, category: "react", questions: [row("Fresh one?"), row("Played one?")] },
    });
    await mongo.db
      .collection("questions")
      .updateOne({ prompt: "Played one?" }, { $set: { "stats.answered": 3 } });

    const { items } = await api.admin.questions.list({});

    expect(await api.admin.questions.delete({ ids: items.map((q) => q.id) })).toEqual({
      deleted: 1,
      kept: 1,
    });
  });
});

describe("import and export", () => {
  it("previews valid, invalid and duplicate rows, then commits only the valid ones", async () => {
    const api = asAdmin();

    await api.admin.categories.create(reactCategory);
    await api.admin.questions.importCommit({
      file: { version: 1, category: "react", questions: [row("Already here?")] },
    });

    const file = {
      version: 1,
      category: "react",
      questions: [
        row("Brand new question?"),
        row("brand NEW question?"),
        row("Already here?"),
        row("Bad index?", { correct: [7] }),
        row("Unknown category?", { category: "vue" }),
        { prompt: 42 },
      ],
    };
    const preview = await api.admin.questions.importPreview({ file });

    expect(preview.counts).toEqual({ valid: 1, invalid: 3, duplicate: 2 });
    expect(preview.rows[1].errors).toEqual(["Same as row 1 in this file"]);
    expect(preview.rows[4].errors).toEqual(['Unknown category "vue"']);

    expect(await api.admin.questions.importCommit({ file, publish: true })).toEqual({
      inserted: 1,
      skipped: 5,
    });
    expect((await api.admin.questions.list({ status: "published" })).total).toBe(1);
  });

  it("rejects a bad envelope", async () => {
    await expect(
      asAdmin().admin.questions.importPreview({ file: { version: 2, questions: [] } })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("exports in the import format and re-imports as all duplicates", async () => {
    const api = asAdmin();

    await api.admin.categories.create(reactCategory);
    await api.admin.questions.importCommit({
      file: {
        version: 1,
        category: "react",
        questions: [
          row("First?"),
          row("What logs?", {
            code: { lang: "js", source: "console.log(1)" },
            references: [{ title: "console.log", url: "https://developer.mozilla.org/x" }],
          }),
        ],
      },
    });

    const exported = await api.admin.questions.export({});

    expect(exported).toMatchObject({ version: 1, category: "react" });
    expect(exported.questions[0]).not.toHaveProperty("references");
    expect(exported.questions[1]).toMatchObject({
      code: { lang: "js" },
      correct: [1],
      references: [{ title: "console.log", url: "https://developer.mozilla.org/x" }],
    });

    const again = await api.admin.questions.importPreview({ file: exported });

    expect(again.counts).toEqual({ valid: 0, invalid: 0, duplicate: 2 });
  });
});
