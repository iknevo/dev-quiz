/**
 * Integration tests for contributors' submissions and the admin review queue,
 * against an in-memory replica set (transactions included).
 */
import { ObjectId } from "mongodb";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { TRPCContext } from "@/services/trpc/init";
import { startTestDb, stopTestDb } from "@/test/test-db";
import { defaultTrackId } from "@/test/tracks";

let root: typeof import("@/services/trpc/root");
let mongo: typeof import("@/lib/db");

type Role = "admin" | "contributor" | "user";

const as = (role: Role | null, id = `${role}-1`) =>
  root.createCaller({
    headers: new Headers(),
    guestId: null,
    session: role ? { user: { id, role, name: id, email: `${id}@test.dev` }, session: {} } : null,
  } as unknown as TRPCContext);

let trackId: string;

const category = (slug: string, isPublished = true) => ({
  trackId,
  name: slug.toUpperCase(),
  slug,
  description: "",
  icon: "code" as const,
  color: "sw-10" as const,
  isPublished,
});

const question = <C extends string | null>(categoryId: C, prompt: string, correct = "o2") => ({
  categoryId,
  type: "single" as const,
  prompt,
  code: null,
  options: [
    { id: "o1", text: "A" },
    { id: "o2", text: "B" },
    { id: "o3", text: "C" },
  ],
  correctOptionIds: [correct],
  explanation: "Because that's how it works.",
  difficulty: "easy" as const,
  tags: [],
  references: [],
});

const row = (prompt: string, extra: Record<string, unknown> = {}) => ({
  type: "single",
  prompt,
  options: ["A", "B", "C"],
  correct: [1],
  explanation: "Because B is the answer.",
  difficulty: "easy",
  ...extra,
});

let reactId: string;

beforeAll(async () => {
  ({ mongo, root } = await startTestDb());
}, 120_000);

afterAll(stopTestDb);

beforeEach(async () => {
  await Promise.all(
    ["questions", "categories", "submissions", "questionReports", "tracks"].map((c) =>
      mongo.db.collection(c).deleteMany({})
    )
  );
  trackId = await defaultTrackId(mongo.db);
  reactId = (await as("admin").admin.categories.create(category("react"))).id;
});

/** Approve (or send back) every pending item of a submission, at the versions the admin sees. */
async function decide(id: string, decision: "approve" | "changes" | "decline", note = "") {
  const review = await as("admin").admin.review.byId({ id });

  return as("admin").admin.review.decide({
    id,
    category:
      review.category?.status === "pending"
        ? { decision, note, version: review.category.version }
        : null,
    items: review.items
      .filter((i) => i.status === "pending")
      .map((i) => ({ itemId: i.id, decision, note, version: i.version })),
  });
}

describe("access", () => {
  it("lets contributors and admins in, and nobody else", async () => {
    await expect(as(null).contribute.categories()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    await expect(as("user").contribute.categories()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(as("contributor").admin.review.list({})).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(as("contributor").admin.questions.list({})).rejects.toMatchObject({
      code: "FORBIDDEN",
    });

    expect(await as("contributor").contribute.categories()).toHaveLength(1);
    expect(await as("admin").contribute.categories()).toHaveLength(1);
  });

  it("only offers published categories and published questions", async () => {
    const hidden = await as("admin").admin.categories.create(category("hidden", false));
    const draft = await as("admin").admin.questions.create({
      ...question(reactId, "A draft question?"),
      status: "draft",
    });

    expect((await as("contributor").contribute.categories()).map((c) => c.slug)).toEqual(["react"]);
    await expect(
      as("contributor").contribute.submissions.submitQuestion(question(hidden.id, "Hidden one?"))
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      as("contributor").contribute.questions.byId({ id: draft.id })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("keeps one contributor's submissions from another", async () => {
    const { id } = await as("contributor").contribute.submissions.submitQuestion(
      question(reactId, "Whose question is this?")
    );

    await expect(
      as("contributor", "contributor-2").contribute.submissions.byId({ id })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("a new question", () => {
  it("goes through changes requested, a revision and approval", async () => {
    const me = as("contributor");
    const { id } = await me.contribute.submissions.submitQuestion(
      question(reactId, "What does useState return?")
    );

    expect(await as("admin").admin.review.pendingCount()).toBe(1);
    expect((await as("admin").admin.dashboard()).pendingReviews).toBe(1);

    await decide(id, "changes", "Option C is a typo");

    const sentBack = await me.contribute.submissions.byId({ id });

    expect(sentBack.status).toBe("changes_requested");
    expect(sentBack.items[0]).toMatchObject({
      status: "changes_requested",
      note: "Option C is a typo",
    });
    expect(await me.contribute.submissions.openCounts()).toMatchObject({ changesRequested: 1 });

    // The admin opens the old version, then the contributor revises.
    const stale = await as("admin").admin.review.byId({ id });

    await me.contribute.submissions.reviseItem({
      id,
      itemId: sentBack.items[0].id,
      values: question(reactId, "What does useState return, exactly?"),
    });
    await expect(
      as("admin").admin.review.decide({
        id,
        items: [
          { itemId: stale.items[0].id, decision: "approve", version: stale.items[0].version },
        ],
      })
    ).rejects.toMatchObject({ code: "CONFLICT" });

    const result = await decide(id, "approve");

    expect(result).toMatchObject({ status: "approved", approved: 1, sentBack: 0 });

    const live = await mongo.db
      .collection("questions")
      .findOne({ prompt: "What does useState return, exactly?" });

    expect(live).toMatchObject({ status: "published", authorId: "contributor-1" });
    expect((await me.contribute.submissions.byId({ id })).items[0].resultId).toBe(
      live!._id.toHexString()
    );
    // Approved work is final.
    await expect(me.contribute.submissions.delete({ id })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });

  it("can be edited by the admin while approving", async () => {
    const { id } = await as("contributor").contribute.submissions.submitQuestion(
      question(reactId, "Wat does useRef return?")
    );
    const review = await as("admin").admin.review.byId({ id });
    const fixed = {
      ...question(reactId, "What does useRef return?"),
      difficulty: "medium" as const,
    };

    // Editing is only for approving: a sent-back item keeps the contributor's text.
    await expect(
      as("admin").admin.review.decide({
        id,
        items: [
          {
            itemId: review.items[0].id,
            decision: "changes",
            note: "Typo",
            version: 0,
            fields: fixed,
          },
        ],
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    await as("admin").admin.review.decide({
      id,
      items: [{ itemId: review.items[0].id, decision: "approve", version: 0, fields: fixed }],
    });

    expect(
      await mongo.db.collection("questions").findOne({ prompt: "What does useRef return?" })
    ).toMatchObject({ difficulty: "medium", status: "published", authorId: "contributor-1" });
    expect(await mongo.db.collection("questions").countDocuments({ prompt: /^Wat / })).toBe(0);

    const detail = await as("contributor").contribute.submissions.byId({ id });

    expect(detail.items[0]).toMatchObject({ status: "approved", editedByAdmin: true });
    expect(detail.history.at(-1)?.summary).toContain("edited by the admin");
  });

  it("checks the admin's version for duplicates too", async () => {
    await as("admin").admin.questions.create({
      ...question(reactId, "Already in the bank?"),
      status: "published",
    });

    const { id } = await as("contributor").contribute.submissions.submitQuestion(
      question(reactId, "Something new?")
    );
    const review = await as("admin").admin.review.byId({ id });

    await expect(
      as("admin").admin.review.decide({
        id,
        items: [
          {
            itemId: review.items[0].id,
            decision: "approve",
            version: 0,
            fields: question(reactId, "Already in the bank?"),
          },
        ],
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("asks for a note when sending back", async () => {
    const { id } = await as("contributor").contribute.submissions.submitQuestion(
      question(reactId, "Is this question clear?")
    );

    await expect(decide(id, "changes")).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("refuses a question already in the bank, at submission and at approval", async () => {
    await as("admin").admin.questions.create({
      ...question(reactId, "Already here?"),
      status: "published",
    });
    await expect(
      as("contributor").contribute.submissions.submitQuestion(question(reactId, "Already here?"))
    ).rejects.toMatchObject({ code: "CONFLICT" });

    const { id } = await as("contributor").contribute.submissions.submitQuestion(
      question(reactId, "Added twice?")
    );

    await as("admin").admin.questions.create({
      ...question(reactId, "Added twice?"),
      status: "draft",
    });
    expect((await as("admin").admin.review.byId({ id })).items[0].duplicate).toBe("bank");
    await expect(decide(id, "approve")).rejects.toMatchObject({ code: "BAD_REQUEST" });
    // Nothing was written.
    expect((await as("contributor").contribute.submissions.byId({ id })).status).toBe("pending");
  });
});

describe("declining", () => {
  it("needs a reason, closes the item for good and frees the question for a new edit", async () => {
    const target = await as("admin").admin.questions.create({
      ...question(reactId, "What does useMemo cache?"),
      status: "published",
    });
    const me = as("contributor");
    const { id } = await me.contribute.submissions.proposeEdit({
      id: target.id,
      values: question(reactId, target.prompt, "o3"),
    });

    await expect(decide(id, "decline")).rejects.toMatchObject({ code: "BAD_REQUEST" });

    const result = await decide(id, "decline", "The current answer is right");

    expect(result).toMatchObject({ status: "declined", approved: 0, sentBack: 0, declined: 1 });

    const detail = await me.contribute.submissions.byId({ id });

    expect(detail.status).toBe("declined");
    expect(detail.counts).toMatchObject({ declined: 1, total: 1 });
    expect(detail.items[0]).toMatchObject({
      status: "declined",
      note: "The current answer is right",
    });
    expect(detail.history.at(-1)).toMatchObject({ action: "reviewed", summary: "1 declined" });
    // The live question is untouched.
    expect(
      await mongo.db.collection("questions").findOne({ _id: new ObjectId(target.id) })
    ).toMatchObject({ correctOptionIds: ["o2"] });

    // Final: it can't be revised or decided again...
    await expect(
      me.contribute.submissions.reviseItem({
        id,
        itemId: detail.items[0].id,
        values: question(reactId, target.prompt, "o1"),
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      as("admin").admin.review.decide({
        id,
        items: [{ itemId: detail.items[0].id, decision: "approve", version: 0 }],
      })
    ).rejects.toMatchObject({ code: "CONFLICT" });

    // ...but it no longer blocks a fresh edit of the question, and it's in the declined queue.
    await me.contribute.submissions.proposeEdit({
      id: target.id,
      values: question(reactId, target.prompt, "o1"),
    });
    expect(
      (await as("admin").admin.review.list({ status: "declined" })).items.map((i) => i.id)
    ).toEqual([id]);
    // Nothing of it went live, so the contributor may delete it.
    await me.contribute.submissions.delete({ id });
  });

  it("mixes with approvals: the batch counts as approved", async () => {
    const { id } = await as("contributor").contribute.submissions.submitImport({
      file: {
        version: 1,
        category: "react",
        questions: [row("Keep me?"), row("Drop me?")],
      },
    });
    const review = await as("admin").admin.review.byId({ id });

    await as("admin").admin.review.decide({
      id,
      items: [
        { itemId: review.items[0].id, decision: "approve", version: 0 },
        { itemId: review.items[1].id, decision: "decline", note: "Off topic", version: 0 },
      ],
    });

    const detail = await as("contributor").contribute.submissions.byId({ id });

    expect(detail.status).toBe("approved");
    expect(detail.counts).toMatchObject({ approved: 1, declined: 1 });
    expect(await mongo.db.collection("questions").countDocuments({ prompt: "Drop me?" })).toBe(0);
  });

  it("declines a proposed category with its questions, and frees its slug", async () => {
    const me = as("contributor");
    const { id } = await me.contribute.proposedCategory.create({
      trackId,
      name: "Cobol",
      slug: "cobol",
      description: "",
      icon: "code",
      color: "sw-3",
    });

    for (const prompt of ["What is a PIC clause?", "What is a copybook?"]) {
      await me.contribute.proposedCategory.addQuestion({ id, values: question(null, prompt) });
    }
    await me.contribute.proposedCategory.submit({ id });

    const review = await as("admin").admin.review.byId({ id });
    const category = { decision: "decline" as const, note: "Out of scope", version: 0 };

    // Its questions can't go live (or be sent back) without it.
    await expect(
      as("admin").admin.review.decide({
        id,
        category,
        items: [{ itemId: review.items[0].id, decision: "approve", version: 0 }],
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    // Declining every question but not the category would leave it empty.
    await expect(
      as("admin").admin.review.decide({
        id,
        items: review.items.map((i) => ({
          itemId: i.id,
          decision: "decline" as const,
          note: "No",
          version: 0,
        })),
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    await as("admin").admin.review.decide({ id, category, items: [] });

    const detail = await me.contribute.submissions.byId({ id });

    expect(detail.status).toBe("declined");
    expect(detail.category).toMatchObject({ status: "declined", note: "Out of scope" });
    expect(detail.items.map((i) => [i.status, i.note])).toEqual([
      ["declined", "Out of scope"],
      ["declined", "Out of scope"],
    ]);
    expect(await mongo.db.collection("categories").countDocuments({ slug: "cobol" })).toBe(0);
    await expect(
      me.contribute.proposedCategory.revise({
        id,
        values: {
          trackId,
          name: "Cobol",
          slug: "cobol",
          description: "",
          icon: "code",
          color: "sw-3",
        },
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    // Someone else may propose the same slug now.
    const { id: again } = await as(
      "contributor",
      "contributor-2"
    ).contribute.proposedCategory.create({
      trackId,
      name: "COBOL",
      slug: "cobol",
      description: "",
      icon: "code",
      color: "sw-3",
    });

    await as("contributor", "contributor-2").contribute.proposedCategory.addQuestion({
      id: again,
      values: question(null, "What is a paragraph?"),
    });
    await as("contributor", "contributor-2").contribute.proposedCategory.submit({ id: again });
  });
});

describe("an edit", () => {
  async function liveQuestion(prompt = "Which hook runs after paint?") {
    const created = await as("admin").admin.questions.create({
      ...question(reactId, prompt),
      status: "published",
    });

    await mongo.db
      .collection("questions")
      .updateOne(
        { _id: new ObjectId(created.id) },
        { $set: { stats: { answered: 7, correct: 2 } } }
      );

    return created;
  }

  it("leaves the live question alone until approved, then keeps its stats", async () => {
    const target = await liveQuestion();
    const me = as("contributor");
    const { id } = await me.contribute.submissions.proposeEdit({
      id: target.id,
      values: question(reactId, target.prompt, "o3"),
    });

    expect((await me.contribute.questions.byId({ id: target.id })).openEditId).toBe(id);
    await expect(
      me.contribute.submissions.proposeEdit({
        id: target.id,
        values: question(reactId, target.prompt, "o1"),
      })
    ).rejects.toMatchObject({ code: "CONFLICT" });

    let review = await as("admin").admin.review.byId({ id });

    expect(review.items[0]).toMatchObject({
      kind: "edit",
      answerKeyChanged: true,
      changedSince: null,
      targetMissing: false,
    });
    expect(review.items[0].live?.correctOptionIds).toEqual(["o2"]);
    expect(await as("admin").admin.review.openEdits({ id: target.id })).toEqual([id]);

    // An admin edits the live question directly in the meantime.
    await as("admin").admin.questions.update({
      id: target.id,
      values: { ...question(reactId, target.prompt), difficulty: "hard", status: "published" },
    });
    review = await as("admin").admin.review.byId({ id });
    expect(review.items[0].changedSince).toBeInstanceOf(Date);

    // Approving it as is would undo the admin's change: refused, and nothing is written.
    await expect(decide(id, "approve")).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(
      await mongo.db.collection("questions").findOne({ _id: new ObjectId(target.id) })
    ).toMatchObject({ correctOptionIds: ["o2"], difficulty: "hard" });

    // The admin merges both: the contributor's answer key and their own difficulty.
    await as("admin").admin.review.decide({
      id,
      items: [
        {
          itemId: review.items[0].id,
          decision: "approve",
          version: review.items[0].version,
          fields: { ...question(reactId, target.prompt, "o3"), difficulty: "hard" },
        },
      ],
    });

    const after = await mongo.db.collection("questions").findOne({ _id: new ObjectId(target.id) });

    expect(after).toMatchObject({
      correctOptionIds: ["o3"],
      difficulty: "hard",
      status: "published",
      stats: { answered: 7, correct: 2 },
    });
    expect(await as("admin").admin.review.openEdits({ id: target.id })).toEqual([]);
  });

  it("refuses an edit that changes nothing", async () => {
    const target = await liveQuestion();

    await expect(
      as("contributor").contribute.submissions.proposeEdit({
        id: target.id,
        values: question(reactId, target.prompt),
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("can't be approved once its question is deleted", async () => {
    const target = await liveQuestion();
    const { id } = await as("contributor").contribute.submissions.proposeEdit({
      id: target.id,
      values: question(reactId, target.prompt, "o1"),
    });

    await mongo.db.collection("questions").deleteOne({ _id: new ObjectId(target.id) });
    expect((await as("admin").admin.review.byId({ id })).items[0].targetMissing).toBe(true);
    await expect(decide(id, "approve")).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("a proposed category", () => {
  async function draftWithQuestions() {
    const me = as("contributor");
    const { id } = await me.contribute.proposedCategory.create({
      trackId,
      name: "Rust",
      slug: "rust",
      description: "Ownership and friends",
      icon: "zap",
      color: "sw-3",
    });

    await me.contribute.proposedCategory.addQuestion({
      id,
      values: question(null, "What is ownership?"),
    });

    const file = {
      version: 1,
      category: "ignored",
      questions: [row("What is borrowing?"), row("What is ownership?"), { prompt: "bad" }],
    };
    const preview = await me.contribute.proposedCategory.importPreview({ id, file });

    expect(preview.counts).toEqual({ valid: 1, invalid: 1, duplicate: 1 });
    expect(await me.contribute.proposedCategory.import({ id, file })).toEqual({
      added: 1,
      skipped: 2,
    });

    return id;
  }

  it("stays a private draft that holds no slug until submitted", async () => {
    const id = await draftWithQuestions();
    const rival = as("contributor", "contributor-2");
    const rust = {
      trackId,
      name: "Rust again",
      slug: "rust",
      description: "",
      icon: "zap",
      color: "sw-3",
    } as const;

    await expect(as("admin").admin.review.byId({ id })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });

    // An unsubmitted (maybe abandoned) draft doesn't reserve its slug...
    const { id: rivalId } = await rival.contribute.proposedCategory.create(rust);

    await rival.contribute.proposedCategory.addQuestion({
      id: rivalId,
      values: question(null, "What is a lifetime?"),
    });
    await rival.contribute.proposedCategory.submit({ id: rivalId });

    // ...but once someone submits, the other draft can't submit the same slug.
    await expect(
      as("contributor").contribute.proposedCategory.submit({ id })
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("creates the category first and publishes it with its questions", async () => {
    const id = await draftWithQuestions();

    await as("contributor").contribute.proposedCategory.submit({ id });

    const review = await as("admin").admin.review.byId({ id });

    // Questions without their category can't go live.
    await expect(
      as("admin").admin.review.decide({
        id,
        category: { decision: "changes", note: "Pick another icon", version: 0 },
        items: [{ itemId: review.items[0].id, decision: "approve", version: 0 }],
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    await decide(id, "approve");

    const rust = await mongo.db.collection("categories").findOne({ slug: "rust" });

    expect(rust).toMatchObject({ name: "Rust", isPublished: true });
    expect(
      await mongo.db
        .collection("questions")
        .countDocuments({ categoryId: rust!._id, status: "published" })
    ).toBe(2);
  });

  it("can be sent back and revised", async () => {
    const id = await draftWithQuestions();
    const me = as("contributor");

    await me.contribute.proposedCategory.submit({ id });
    await decide(id, "changes", "Fix the name");
    await me.contribute.proposedCategory.revise({
      id,
      values: {
        trackId,
        name: "Rust lang",
        slug: "rust",
        description: "",
        icon: "zap",
        color: "sw-3",
      },
    });

    const detail = await me.contribute.submissions.byId({ id });

    expect(detail.category).toMatchObject({ status: "pending", version: 1 });
    expect(detail.status).toBe("pending");
  });
});

describe("an import", () => {
  it("submits only valid rows for published categories", async () => {
    await as("admin").admin.categories.create(category("hidden", false));

    const file = {
      version: 1,
      category: "react",
      questions: [row("What is JSX?"), row("Hidden?", { category: "hidden" }), { prompt: "x" }],
    };
    const preview = await as("contributor").contribute.submissions.importPreview({ file });

    expect(preview.counts).toEqual({ valid: 1, invalid: 2, duplicate: 0 });

    const result = await as("contributor").contribute.submissions.submitImport({ file });

    expect(result).toMatchObject({ submitted: 1, skipped: 2 });
    expect((await as("admin").admin.review.list({})).items[0]).toMatchObject({
      kind: "import",
      counts: { pending: 1, total: 1 },
    });
  });

  it("can be partly approved and partly sent back", async () => {
    const { id } = await as("contributor").contribute.submissions.submitImport({
      file: {
        version: 1,
        category: "react",
        questions: [row("Question one?"), row("Question two?")],
      },
    });
    const review = await as("admin").admin.review.byId({ id });

    await as("admin").admin.review.decide({
      id,
      items: [
        { itemId: review.items[0].id, decision: "approve", version: 0 },
        { itemId: review.items[1].id, decision: "changes", note: "Too vague", version: 0 },
      ],
    });

    const detail = await as("contributor").contribute.submissions.byId({ id });

    expect(detail.status).toBe("changes_requested");
    expect(detail.counts).toMatchObject({ approved: 1, changes_requested: 1 });

    await as("contributor").contribute.submissions.withdrawItem({ id, itemId: review.items[1].id });
    expect((await as("contributor").contribute.submissions.byId({ id })).status).toBe("approved");
  });
});

describe("reports and data", () => {
  it("shows contributors open reports without the reporter", async () => {
    const live = await as("admin").admin.questions.create({
      ...question(reactId, "Reported question?"),
      status: "published",
    });

    await mongo.db.collection("questionReports").insertOne({
      questionId: new ObjectId(live.id),
      userId: new ObjectId().toHexString(),
      reason: "typo",
      note: "",
      status: "open",
      createdAt: new Date(),
      resolvedAt: null,
      resolvedBy: null,
    });

    const reports = await as("contributor").contribute.reports({});

    expect(reports.items).toHaveLength(1);
    expect(reports.items[0]).not.toHaveProperty("reporter");
    expect(reports.items[0].question?.id).toBe(live.id);
  });

  it("deletes a contributor's submissions with their account data", async () => {
    const { deleteUserData } = await import("@/features/core/server/user-data.service");

    await as("contributor").contribute.submissions.submitQuestion(
      question(reactId, "Will this be deleted?")
    );
    await deleteUserData("contributor-1");
    expect(await mongo.db.collection("submissions").countDocuments()).toBe(0);
  });
});

describe("tracks", () => {
  it("needs a published track for a proposed category, and creates the category in it", async () => {
    const api = as("admin");
    const hidden = await api.admin.tracks.create({
      name: "Hidden",
      slug: "hidden-track",
      icon: "zap",
      color: "sw-3",
      isPublished: false,
    });
    const data = await api.admin.tracks.create({
      name: "Data",
      slug: "data",
      icon: "database",
      color: "sw-3",
      isPublished: true,
    });
    const me = as("contributor");
    const proposal = {
      name: "SQL",
      slug: "sql",
      description: "",
      icon: "database",
      color: "sw-3",
    } as const;

    await expect(
      me.contribute.proposedCategory.create({ ...proposal, trackId: hidden.id })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect((await me.contribute.tracks()).map((t) => t.slug)).toEqual(["webdev", "data"]);

    const { id } = await me.contribute.proposedCategory.create({ ...proposal, trackId: data.id });

    await me.contribute.proposedCategory.addQuestion({
      id,
      values: question(null, "What does SELECT return?"),
    });
    await me.contribute.proposedCategory.submit({ id });
    expect((await api.admin.review.byId({ id })).category?.trackName).toBe("Data");
    await decide(id, "approve");

    const sql = await mongo.db.collection("categories").findOne({ slug: "sql" });

    expect(sql?.trackId.toHexString()).toBe(data.id);
  });
});

describe("review fixes", () => {
  it("deletes a submission when its last question is withdrawn", async () => {
    const me = as("contributor");
    const { id } = await me.contribute.submissions.submitQuestion(
      question(reactId, "Only question here?")
    );
    const [item] = (await me.contribute.submissions.byId({ id })).items;

    expect(await me.contribute.submissions.withdrawItem({ id, itemId: item.id })).toEqual({
      deleted: true,
    });
    expect(await mongo.db.collection("submissions").countDocuments()).toBe(0);
  });

  it("lets a contributor withdraw the last question once their category is live", async () => {
    const me = as("contributor");
    const { id } = await me.contribute.proposedCategory.create({
      trackId,
      name: "Go",
      slug: "go",
      description: "",
      icon: "zap",
      color: "sw-3",
    });

    await me.contribute.proposedCategory.addQuestion({
      id,
      values: question(null, "What is a goroutine?"),
    });
    await me.contribute.proposedCategory.submit({ id });

    const review = await as("admin").admin.review.byId({ id });

    await as("admin").admin.review.decide({
      id,
      category: { decision: "approve", note: "", version: 0 },
      items: [{ itemId: review.items[0].id, decision: "changes", note: "Too short", version: 0 }],
    });
    await me.contribute.submissions.withdrawItem({ id, itemId: review.items[0].id });

    expect((await me.contribute.submissions.byId({ id })).status).toBe("approved");
  });

  it("caps a proposed category at 500 questions", async () => {
    const me = as("contributor");
    const { id } = await me.contribute.proposedCategory.create({
      trackId,
      name: "Big",
      slug: "big",
      description: "",
      icon: "zap",
      color: "sw-3",
    });
    const file = (from: number, n: number) => ({
      version: 1,
      questions: Array.from({ length: n }, (_, i) => row(`Generated question number ${from + i}?`)),
    });

    await me.contribute.proposedCategory.import({ id, file: file(0, 400) });
    await expect(
      me.contribute.proposedCategory.import({ id, file: file(400, 150) })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await me.contribute.proposedCategory.import({ id, file: file(400, 100) });
    await expect(
      me.contribute.proposedCategory.addQuestion({ id, values: question(null, "One too many?") })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("only shows contributors what players can see", async () => {
    const hidden = await as("admin").admin.categories.create(category("hidden", false));
    const inHidden = await as("admin").admin.questions.create({
      ...question(hidden.id, "In a hidden category?"),
      status: "published",
    });
    const draft = await as("admin").admin.questions.create({
      ...question(reactId, "A draft question here?"),
      status: "draft",
    });
    const report = (questionId: string) => ({
      questionId: new ObjectId(questionId),
      userId: new ObjectId().toHexString(),
      reason: "typo",
      note: "",
      status: "open",
      createdAt: new Date(),
      resolvedAt: null,
      resolvedBy: null,
    });

    await mongo.db
      .collection("questionReports")
      .insertMany([report(inHidden.id), report(draft.id)]);

    const me = as("contributor");

    expect((await me.contribute.reports({})).items).toEqual([]);
    expect((await me.contribute.questions.list({})).items.map((q) => q.id)).not.toContain(
      inHidden.id
    );
    await expect(me.contribute.questions.byId({ id: inHidden.id })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(
      me.contribute.submissions.proposeEdit({
        id: inHidden.id,
        values: question(hidden.id, "In a hidden category, edited?"),
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("doesn't flag two edits of the same question as duplicates", async () => {
    const target = await as("admin").admin.questions.create({
      ...question(reactId, "Which hook reads context?"),
      status: "published",
    });
    const edit = (who: string, correct: string) =>
      as("contributor", who).contribute.submissions.proposeEdit({
        id: target.id,
        values: question(reactId, target.prompt, correct),
      });
    const { id } = await edit("contributor-1", "o1");

    await edit("contributor-2", "o3");
    expect((await as("admin").admin.review.byId({ id })).items[0].duplicate).toBeNull();
  });
});
