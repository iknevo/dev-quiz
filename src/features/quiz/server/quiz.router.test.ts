/**
 * Integration tests for the quiz router against an in-memory replica set,
 * set up by src/test/test-db.ts.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { TRPCContext } from "@/services/trpc/init";
import { startTestDb, stopTestDb } from "@/test/test-db";

let root: typeof import("@/services/trpc/root");
let mongo: typeof import("@/lib/db");

const GUEST_A = "11111111-1111-4111-8111-111111111111";
const GUEST_B = "22222222-2222-4222-8222-222222222222";

const ctx = (who: { user?: string; guest?: string }) =>
  ({
    headers: new Headers(),
    guestId: who.guest ?? null,
    session: who.user
      ? {
          user: { id: who.user, role: "user", name: who.user, email: `${who.user}@t.dev` },
          session: {},
        }
      : null,
  }) as unknown as TRPCContext;

const as = (who: { user?: string; guest?: string }) => root.createCaller(ctx(who));
const admin = () =>
  root.createCaller({
    ...ctx({}),
    session: { user: { id: "admin", role: "admin" }, session: {} },
  } as unknown as TRPCContext);

/** The correct option ids for a question, read straight from the DB. */
async function answerFor(questionId: string) {
  const { ObjectId } = await import("mongodb");
  const q = await mongo.db.collection("questions").findOne({ _id: new ObjectId(questionId) });

  return q!.correctOptionIds as string[];
}

const row = (i: number, extra: Record<string, unknown> = {}) => ({
  type: "single",
  prompt: `Question number ${i}?`,
  options: ["A", "B", "C", "D"],
  correct: [i % 4],
  explanation: `Because option ${i % 4} is right.`,
  difficulty: (["easy", "medium", "hard"] as const)[i % 3],
  references: [{ title: "Read the docs", url: `https://docs.example/q${i}` }],
  ...extra,
});

beforeAll(async () => {
  ({ mongo, root } = await startTestDb());
}, 120_000);

afterAll(stopTestDb);

beforeEach(async () => {
  for (const name of ["questions", "categories", "attempts"]) {
    await mongo.db.collection(name).deleteMany({});
  }

  const api = admin();

  await api.admin.categories.create({
    name: "React",
    slug: "react",
    icon: "code",
    color: "sw-10",
    isPublished: true,
  });
  await api.admin.categories.create({
    name: "Hidden",
    slug: "hidden",
    icon: "code",
    color: "sw-2",
  });
  await api.admin.questions.importCommit({
    publish: true,
    file: {
      version: 1,
      category: "react",
      questions: [
        ...Array.from({ length: 8 }, (_, i) => row(i)),
        row(99, {
          type: "multiple",
          prompt: "Pick the hooks",
          options: ["useA", "useB", "x"],
          correct: [0, 1],
        }),
      ],
    },
  });
  await api.admin.questions.importCommit({
    file: { version: 1, category: "react", questions: [row(50, { prompt: "A draft question?" })] },
  });
});

describe("categories", () => {
  it("lists only published categories, counting published questions", async () => {
    const list = await as({}).quiz.categories();

    expect(list.map((c) => c.slug)).toEqual(["react"]);
    expect(list[0].questionCount).toBe(9);
  });
});

describe("playing", () => {
  it("never leaks answers before an item is answered", async () => {
    const api = as({ guest: GUEST_A });
    const { attemptId } = await api.quiz.start({ categorySlug: "react", count: 5 });
    const served = await api.quiz.next({ attemptId });
    const state = await api.quiz.state({ attemptId });
    const payload = JSON.stringify({ served, state });

    const { ObjectId } = await import("mongodb");
    const stored = await mongo.db
      .collection("questions")
      .findOne({ _id: new ObjectId(served!.question.id) });

    // Every option is served (shuffled), whichever question $sample picked.
    expect(served!.question.options.map((o) => o.id).sort()).toEqual(
      stored!.options.map((o: { id: string }) => o.id).sort()
    );
    expect(payload).not.toContain("correctOptionIds");
    expect(payload).not.toContain("explanation");
    expect(payload).not.toContain("Because option");
    expect(payload).not.toContain("references");
    expect(payload).not.toContain("docs.example");
  });

  it("grades on the server, refuses a second answer and bumps question stats", async () => {
    const api = as({ user: "u1" });
    const { attemptId } = await api.quiz.start({ categorySlug: "react", count: 5 });
    const served = (await api.quiz.next({ attemptId }))!;
    const correct = await answerFor(served.question.id);
    const answer = await api.quiz.answer({ attemptId, index: served.index, selected: correct });

    expect(answer.result).toMatchObject({ correct: true, correctOptionIds: correct });
    expect(answer.result.references).toEqual([
      { title: "Read the docs", url: expect.stringMatching(/^https:\/\/docs\.example\/q/) },
    ]);
    expect(answer.score).toBe(served.question.points);
    await expect(
      api.quiz.answer({ attemptId, index: served.index, selected: correct })
    ).rejects.toMatchObject({ code: "CONFLICT" });

    const { ObjectId } = await import("mongodb");
    const q = await mongo.db
      .collection("questions")
      .findOne({ _id: new ObjectId(served.question.id) });

    expect(q!.stats).toEqual({ answered: 1, correct: 1 });
  });

  it("refuses answering an item that hasn't been served", async () => {
    const api = as({ guest: GUEST_A });
    const { attemptId } = await api.quiz.start({ categorySlug: "react", count: 5 });

    await expect(api.quiz.answer({ attemptId, index: 0, selected: ["o1"] })).rejects.toMatchObject({
      code: "PRECONDITION_FAILED",
    });
  });

  it("serves the same item again on reload", async () => {
    const api = as({ guest: GUEST_A });
    const { attemptId } = await api.quiz.start({ categorySlug: "react", count: 5 });
    const first = await api.quiz.next({ attemptId });
    const again = await api.quiz.next({ attemptId });

    expect(again).toMatchObject({ index: first!.index, servedAt: first!.servedAt });
  });

  it("hides attempts from other players", async () => {
    const { attemptId } = await as({ guest: GUEST_A }).quiz.start({
      categorySlug: "react",
      count: 5,
    });

    for (const other of [{ guest: GUEST_B }, { user: "u2" }, {}]) {
      await expect(as(other).quiz.state({ attemptId })).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    }
    // The same browser keeps access after signing in.
    await expect(
      as({ user: "u3", guest: GUEST_A }).quiz.state({ attemptId })
    ).resolves.toBeTruthy();
  });

  it("keys guests by cookie and gives their attempts a TTL", async () => {
    const { attemptId } = await as({ guest: GUEST_A }).quiz.start({
      categorySlug: "react",
      count: 5,
    });
    const { ObjectId } = await import("mongodb");
    const doc = await mongo.db.collection("attempts").findOne({ _id: new ObjectId(attemptId) });

    expect(doc).toMatchObject({ guestId: GUEST_A, userId: null });
    expect(doc!.expiresAt).toBeInstanceOf(Date);
  });

  it("counts a late timed answer as a timeout", async () => {
    const api = as({ guest: GUEST_A });
    const { attemptId } = await api.quiz.start({ categorySlug: "react", count: 5, timed: true });
    const served = (await api.quiz.next({ attemptId }))!;
    const { ObjectId } = await import("mongodb");

    await mongo.db
      .collection("attempts")
      .updateOne(
        { _id: new ObjectId(attemptId) },
        { $set: { [`items.${served.index}.servedAt`]: new Date(Date.now() - 33_000) } }
      );

    const answer = await api.quiz.answer({
      attemptId,
      index: served.index,
      selected: await answerFor(served.question.id),
    });

    expect(answer.result).toMatchObject({ correct: false, timedOut: true, selected: [] });
    expect(answer.score).toBe(0);
  });

  it("filters by difficulty and refuses unpublished categories", async () => {
    const api = as({ guest: GUEST_A });
    const { attemptId } = await api.quiz.start({
      categorySlug: "react",
      count: 20,
      difficulty: "hard",
    });
    const state = await api.quiz.state({ attemptId });

    expect(state.total).toBe(2);
    await expect(api.quiz.start({ categorySlug: "hidden", count: 5 })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});

describe("mixed and topic quizzes", () => {
  /** Adds a published "css" category, and a question to the unpublished "hidden" one. */
  async function addCategories() {
    const api = admin();

    await api.admin.categories.create({
      name: "CSS",
      slug: "css",
      icon: "layout",
      color: "sw-5",
      isPublished: true,
    });
    for (const [category, prompt, tags] of [
      ["css", "Which property makes a grid?", ["layout"]],
      ["css", "What does z-index stack?", ["layout", "hooks"]],
      ["hidden", "A question nobody may see?", ["hooks"]],
    ] as const) {
      await api.admin.questions.importCommit({
        publish: true,
        file: { version: 1, category, questions: [row(1, { prompt, tags: [...tags] })] },
      });
    }
  }

  async function categoriesOf(api: ReturnType<typeof as>, attemptId: string) {
    const results = await api.quiz.results({ attemptId });
    const { ObjectId } = await import("mongodb");
    const ids = results.items.map((i) => new ObjectId(i.question.id));
    const docs = await mongo.db
      .collection("questions")
      .find({ _id: { $in: ids } })
      .toArray();
    const cats = await mongo.db.collection("categories").find().toArray();
    const slugOf = new Map(cats.map((c) => [c._id.toHexString(), c.slug as string]));

    return {
      results,
      docs,
      slugs: new Set(docs.map((d) => slugOf.get(d.categoryId.toHexString()))),
    };
  }

  it("draws a mixed quiz from every published category, never a hidden one", async () => {
    await addCategories();
    const api = as({ guest: GUEST_A });
    const { attemptId } = await api.quiz.start({ categorySlug: null, count: 20 });

    await api.quiz.finish({ attemptId });
    const { results, slugs } = await categoriesOf(api, attemptId);

    expect(results.total).toBe(11);
    expect([...slugs].sort()).toEqual(["css", "react"]);
    expect(results.category).toMatchObject({ name: "Mixed", slug: "" });
    expect(results.replay).toEqual({
      kind: "quiz",
      input: { categorySlug: null, count: 20, difficulty: null, tag: null, timed: false },
    });
  });

  it("filters by tag, within a category or across all of them", async () => {
    await addCategories();
    await mongo.db.collection("questions").updateMany(
      { prompt: { $in: ["Question number 0?", "Question number 1?"] } },
      {
        $set: { tags: ["hooks"] },
      }
    );
    const api = as({ guest: GUEST_A });

    const inReact = await api.quiz.start({ categorySlug: "react", tag: "hooks", count: 10 });
    const everywhere = await api.quiz.start({ categorySlug: null, tag: "hooks", count: 10 });

    for (const { attemptId } of [inReact, everywhere]) await api.quiz.finish({ attemptId });

    const react = await categoriesOf(api, inReact.attemptId);
    const all = await categoriesOf(api, everywhere.attemptId);

    expect(react.results.total).toBe(2);
    expect(react.results.category.name).toBe("React · #hooks");
    expect(all.results.total).toBe(3);
    expect([...all.slugs].sort()).toEqual(["css", "react"]);
    expect(all.docs.every((d) => d.tags.includes("hooks"))).toBe(true);
    expect(all.results.replay?.input).toMatchObject({ categorySlug: null, tag: "hooks" });

    await expect(
      api.quiz.start({ categorySlug: "react", tag: "nope", count: 5 })
    ).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
  });

  it("counts published questions per tag for the setup screens", async () => {
    await addCategories();
    const mixed = await as({}).quiz.mixed();
    const css = await as({}).quiz.category({ slug: "css" });

    expect(mixed.questionCount).toBe(11);
    expect(mixed.tags).toEqual([
      { tag: "layout", count: 2 },
      { tag: "hooks", count: 1 },
    ]);
    expect(css.tags).toEqual([
      { tag: "layout", count: 2 },
      { tag: "hooks", count: 1 },
    ]);
  });

  it("reserves the mix slug for the mixed quiz", async () => {
    await expect(
      admin().admin.categories.create({ name: "Mix", slug: "mix", icon: "code", color: "sw-2" })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("results", () => {
  it("are locked until finished, then show every item", async () => {
    const api = as({ guest: GUEST_A });
    const { attemptId } = await api.quiz.start({ categorySlug: "react", count: 5 });
    const served = (await api.quiz.next({ attemptId }))!;

    await api.quiz.answer({ attemptId, index: served.index, selected: ["o1", "o2"].slice(0, 1) });
    await expect(api.quiz.results({ attemptId })).rejects.toMatchObject({
      code: "PRECONDITION_FAILED",
    });

    await api.quiz.finish({ attemptId });
    const results = await api.quiz.results({ attemptId });

    expect(results.total).toBe(5);
    expect(results.items.filter((i) => i.outcome === "skipped")).toHaveLength(4);
    expect(results.items[0].explanation).toMatch(/Because option/);
    expect(results.isGuest).toBe(true);
    await expect(api.quiz.answer({ attemptId, index: 1, selected: ["o1"] })).rejects.toMatchObject({
      code: "PRECONDITION_FAILED",
    });
  });
});
