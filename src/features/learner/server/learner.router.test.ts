/**
 * Integration tests for per-user stats, review mode, the learner router and
 * the guest claim, against an in-memory replica set (src/test/test-db.ts).
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { TRPCContext } from "@/services/trpc/init";
import { startTestDb, stopTestDb } from "@/test/test-db";
import { defaultTrackId } from "@/test/tracks";

let root: typeof import("@/services/trpc/root");
let mongo: typeof import("@/lib/db");

const GUEST = "33333333-3333-4333-8333-333333333333";

type Who = { user?: string; guest?: string; role?: "admin" | "user" };

const as = (who: Who) =>
  root.createCaller({
    headers: new Headers(),
    guestId: who.guest ?? null,
    session: who.user
      ? { user: { id: who.user, role: who.role ?? "user", name: who.user }, session: {} }
      : null,
  } as unknown as TRPCContext);

const row = (i: number, category = "react") => ({
  category,
  type: "single",
  prompt: `Learner question ${category} ${i}?`,
  options: ["A", "B", "C", "D"],
  correct: [i % 4],
  explanation: `Because option ${i % 4} is right.`,
  difficulty: "easy",
});

/** Correct option ids, read straight from the DB. */
async function correctIds(questionId: string) {
  const { ObjectId } = await import("mongodb");
  const q = await mongo.db.collection("questions").findOne({ _id: new ObjectId(questionId) });

  return q!.correctOptionIds as string[];
}

/** Play a whole attempt, answering right or wrong per index, then finish. Returns question ids by outcome. */
async function play(who: Who, attemptId: string, right: (index: number) => boolean) {
  const api = as(who);
  const outcome = { right: [] as string[], wrong: [] as string[] };

  for (;;) {
    const served = await api.quiz.next({ attemptId });

    if (!served) break;

    const ids = await correctIds(served.question.id);
    const isRight = right(served.index);
    const wrongPick = served.question.options.find((o) => !ids.includes(o.id))!.id;

    await api.quiz.answer({
      attemptId,
      index: served.index,
      selected: isRight ? ids : [wrongPick],
    });
    outcome[isRight ? "right" : "wrong"].push(served.question.id);
  }
  await api.quiz.finish({ attemptId });

  return outcome;
}

const stats = (userId: string) =>
  mongo.db.collection("userQuestionStats").find({ userId }).toArray();

beforeAll(async () => {
  ({ mongo, root } = await startTestDb());
}, 120_000);

afterAll(stopTestDb);

let trackId: string;

beforeEach(async () => {
  for (const name of [
    "questions",
    "categories",
    "attempts",
    "userQuestionStats",
    "bookmarks",
    "questionReports",
    "tracks",
  ]) {
    await mongo.db.collection(name).deleteMany({});
  }
  trackId = await defaultTrackId(mongo.db);

  const admin = as({ user: "admin", role: "admin" });

  for (const [name, slug] of [
    ["React", "react"],
    ["CSS", "css"],
  ]) {
    await admin.admin.categories.create({
      trackId,
      name,
      slug,
      icon: "code",
      color: "sw-10",
      isPublished: true,
    });
  }
  await admin.admin.questions.importCommit({
    publish: true,
    file: {
      version: 1,
      questions: [...Array.from({ length: 5 }, (_, i) => row(i)), row(0, "css"), row(1, "css")],
    },
  });
});

describe("user stats", () => {
  it("flags wrong answers, leaves right ones, and counts accuracy per category", async () => {
    const who = { user: "u1" };
    const { attemptId } = await as(who).quiz.start({ categorySlug: "react", count: 5 });
    const outcome = await play(who, attemptId, (i) => i < 3);
    const docs = await stats("u1");

    expect(docs).toHaveLength(5);
    expect(
      docs
        .filter((d) => d.needsReview)
        .map((d) => d.questionId.toHexString())
        .sort()
    ).toEqual(outcome.wrong.sort());

    const overview = await as(who).learner.overview();
    const react = overview.categories.find((c) => c.slug === "react")!;

    expect(overview).toMatchObject({ quizzes: 1, answered: 5, accuracy: 60, toReview: 2 });
    expect(react).toMatchObject({ answered: 5, correct: 3, accuracy: 60, seen: 5, toReview: 2 });
    expect(overview.categories.find((c) => c.slug === "css")).toMatchObject({
      answered: 0,
      accuracy: null,
    });
  });

  it("flags a timeout", async () => {
    const who = { user: "u1" };
    const api = as(who);
    const { attemptId } = await api.quiz.start({ categorySlug: "react", count: 5, timed: true });
    const served = (await api.quiz.next({ attemptId }))!;
    const { ObjectId } = await import("mongodb");

    await mongo.db
      .collection("attempts")
      .updateOne(
        { _id: new ObjectId(attemptId) },
        { $set: { [`items.${served.index}.servedAt`]: new Date(Date.now() - 40_000) } }
      );
    await api.quiz.answer({ attemptId, index: served.index, selected: [] });

    const [doc] = await stats("u1");

    expect(doc).toMatchObject({ needsReview: true, wrongCount: 1, correctCount: 0 });
  });

  it("records nothing for guests", async () => {
    const { attemptId } = await as({ guest: GUEST }).quiz.start({
      categorySlug: "react",
      count: 5,
    });

    await play({ guest: GUEST }, attemptId, () => false);
    expect(await mongo.db.collection("userQuestionStats").countDocuments()).toBe(0);
  });
});

describe("review mode", () => {
  it("serves only flagged questions and clears them when answered right", async () => {
    const who = { user: "u1" };
    const { attemptId } = await as(who).quiz.start({ categorySlug: "react", count: 5 });
    const outcome = await play(who, attemptId, (i) => i >= 2);

    expect((await as(who).learner.reviewSummary()).total).toBe(2);

    const review = await as(who).quiz.startReview({ count: 10 });
    const state = await as(who).quiz.state({ attemptId: review.attemptId });

    expect(state).toMatchObject({
      mode: "review",
      total: 2,
      category: { name: "Review mistakes" },
    });

    const reviewed = await play(who, review.attemptId, () => true);

    expect(reviewed.right.sort()).toEqual(outcome.wrong.sort());
    expect((await as(who).learner.reviewSummary()).total).toBe(0);
    await expect(as(who).quiz.startReview({ count: 5 })).rejects.toMatchObject({
      code: "PRECONDITION_FAILED",
    });
  });

  it("can be limited to a category and skips unpublished questions", async () => {
    const who = { user: "u1" };

    for (const slug of ["react", "css"]) {
      const { attemptId } = await as(who).quiz.start({ categorySlug: slug, count: 5 });

      await play(who, attemptId, () => false);
    }

    const summary = await as(who).learner.reviewSummary();

    expect(summary.categories.map((c) => [c.slug, c.toReview])).toEqual([
      ["react", 5],
      ["css", 2],
    ]);

    // Unpublish one React question: it drops out of the review.
    const [first] = await mongo.db
      .collection("questions")
      .find({ prompt: /react 0/ })
      .toArray();

    await as({ user: "admin", role: "admin" }).admin.questions.setStatus({
      ids: [first._id.toHexString()],
      status: "draft",
    });

    const { attemptId } = await as(who).quiz.startReview({ categorySlug: "react", count: 20 });
    const state = await as(who).quiz.state({ attemptId });

    expect(state.total).toBe(4);
    expect(state.category.name).toBe("Review · React");
  });

  it("is for signed-in players only", async () => {
    const guest = as({ guest: GUEST });

    await expect(guest.quiz.startReview({ count: 5 })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    await expect(guest.learner.overview()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(guest.learner.history({})).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

describe("weak topics", () => {
  it("sums answers per tag over playable questions and lists the weak ones, worst first", async () => {
    const questions = mongo.db.collection("questions");
    const byPrompt = async (prompt: string) => (await questions.findOne({ prompt }))!;
    const [q0, q1, q2, q3, css0] = await Promise.all([
      byPrompt("Learner question react 0?"),
      byPrompt("Learner question react 1?"),
      byPrompt("Learner question react 2?"),
      byPrompt("Learner question react 3?"),
      byPrompt("Learner question css 0?"),
    ]);

    await questions.updateMany({ _id: { $in: [q0._id, q1._id] } }, { $set: { tags: ["hooks"] } });
    await questions.updateOne({ _id: q2._id }, { $set: { tags: ["state"], status: "archived" } });
    await questions.updateOne({ _id: q3._id }, { $set: { tags: ["jsx", "state"] } });
    await questions.updateOne({ _id: css0._id }, { $set: { tags: ["layout"] } });

    const stat = (
      q: { _id: unknown; categoryId?: unknown },
      correctCount: number,
      wrongCount: number
    ) => ({
      userId: "u1",
      questionId: q._id,
      categoryId: q.categoryId,
      correctCount,
      wrongCount,
      needsReview: wrongCount > 0,
    });

    await mongo.db.collection("userQuestionStats").insertMany([
      stat(q0, 1, 2), // hooks
      stat(q1, 0, 1), // hooks: 1 of 4 right
      stat(q2, 0, 9), // archived: ignored
      stat(q3, 2, 1), // jsx and state: 2 of 3
      stat(css0, 0, 2), // layout: too few answers
      { ...stat(q0, 0, 5), userId: "someone-else" },
    ]);

    expect(await as({ user: "u1" }).learner.weakTopics()).toEqual([
      {
        tag: "hooks",
        answered: 4,
        accuracy: 25,
        track: { slug: "webdev", name: "Web development" },
      },
      { tag: "jsx", answered: 3, accuracy: 67, track: { slug: "webdev", name: "Web development" } },
      {
        tag: "state",
        answered: 3,
        accuracy: 67,
        track: { slug: "webdev", name: "Web development" },
      },
    ]);
  });
});

describe("bookmarks", () => {
  const idOf = async (prompt: string) =>
    (await mongo.db.collection("questions").findOne({ prompt }))!._id.toHexString();

  it("toggles, lists playable questions without answers, and is per user", async () => {
    const api = as({ user: "u1" });
    const [q0, q1] = await Promise.all([
      idOf("Learner question react 0?"),
      idOf("Learner question css 1?"),
    ]);

    expect(await api.learner.bookmarks.toggle({ questionId: q0 })).toEqual({ bookmarked: true });
    await api.learner.bookmarks.toggle({ questionId: q1 });
    expect((await api.learner.bookmarks.ids()).sort()).toEqual([q0, q1].sort());
    expect(await as({ user: "u2" }).learner.bookmarks.ids()).toEqual([]);

    // An archived question stays saved but isn't listed.
    const { ObjectId } = await import("mongodb");

    await mongo.db
      .collection("questions")
      .updateOne({ _id: new ObjectId(q1) }, { $set: { status: "archived" } });
    const list = await api.learner.bookmarks.list();

    expect(list.map((q) => q.id)).toEqual([q0]);
    expect(list[0]).toMatchObject({
      prompt: "Learner question react 0?",
      category: { name: "React" },
    });
    expect(JSON.stringify(list)).not.toMatch(/correctOptionIds|explanation/);

    expect(await api.learner.bookmarks.toggle({ questionId: q0 })).toEqual({ bookmarked: false });
    expect(await api.learner.bookmarks.ids()).toEqual([q1]);
  });

  it("refuses unknown questions and guests", async () => {
    await expect(
      as({ user: "u1" }).learner.bookmarks.toggle({ questionId: "65a000000000000000000001" })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(as({ guest: GUEST }).learner.bookmarks.ids()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it("plays a quiz of saved questions, replayable as one", async () => {
    const who = { user: "u1" };
    const api = as(who);
    const saved = [await idOf("Learner question react 1?"), await idOf("Learner question css 0?")];

    await expect(api.quiz.startReview({ source: "bookmarks", count: 5 })).rejects.toMatchObject({
      code: "PRECONDITION_FAILED",
    });
    for (const questionId of saved) await api.learner.bookmarks.toggle({ questionId });

    const { attemptId } = await api.quiz.startReview({ source: "bookmarks", count: 5 });
    const outcome = await play(who, attemptId, () => false);
    const results = await api.quiz.results({ attemptId });

    expect([...outcome.wrong].sort()).toEqual([...saved].sort());
    expect(results.category.name).toBe("Saved questions");
    expect(results.reviewSource).toBe("bookmarks");
    expect(results.replay).toEqual({
      kind: "review",
      input: { categorySlug: null, count: 5, source: "bookmarks" },
    });

    const css = await api.quiz.startReview({ source: "bookmarks", categorySlug: "css", count: 5 });

    expect((await api.quiz.state({ attemptId: css.attemptId })).total).toBe(1);
  });
});

describe("question reports", () => {
  // A real user id, so the admin list can show the reporter's name.
  const REPORTER = "65b000000000000000000001";

  async function answeredQuestion() {
    const who = { user: REPORTER };
    const { attemptId } = await as(who).quiz.start({ categorySlug: "css", count: 5 });
    const outcome = await play(who, attemptId, () => false);

    return outcome.wrong[0];
  }

  it("takes one open report per player and question, only for questions they answered", async () => {
    const { ObjectId } = await import("mongodb");
    const api = as({ user: REPORTER });
    const unseen = (await mongo.db
      .collection("questions")
      .findOne({ prompt: "Learner question react 0?" }))!._id.toHexString();

    await expect(
      api.learner.reportQuestion({ questionId: unseen, reason: "typo" })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    const questionId = await answeredQuestion();

    await expect(
      api.learner.reportQuestion({ questionId, reason: "other", note: " " })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(
      await api.learner.reportQuestion({ questionId, reason: "wrong_answer", note: "B is right" })
    ).toEqual({ ok: true });
    await expect(api.learner.reportQuestion({ questionId, reason: "typo" })).rejects.toMatchObject({
      code: "CONFLICT",
    });
    await expect(
      as({ guest: GUEST }).learner.reportQuestion({ questionId, reason: "typo" })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    expect(
      await mongo.db.collection("questionReports").findOne({ questionId: new ObjectId(questionId) })
    ).toMatchObject({
      userId: REPORTER,
      reason: "wrong_answer",
      note: "B is right",
      status: "open",
    });
  });

  it("lets admins list, resolve and reopen reports, and nobody else", async () => {
    const { ObjectId } = await import("mongodb");

    await mongo.db.collection("user").deleteMany({});
    await mongo.db.collection("user").insertOne({
      _id: new ObjectId(REPORTER),
      name: "Rita Reporter",
      email: "rita@example.com",
    });
    const questionId = await answeredQuestion();

    await as({ user: REPORTER }).learner.reportQuestion({ questionId, reason: "unclear" });

    const admin = as({ user: "admin", role: "admin" });
    const open = await admin.admin.reports.list({ status: "open" });

    expect(open.total).toBe(1);
    expect(open.items[0]).toMatchObject({
      reason: "unclear",
      question: { id: questionId, category: "CSS" },
      reporter: { id: REPORTER, name: "Rita Reporter", email: "rita@example.com" },
    });
    expect(await admin.admin.reports.openCount({ id: questionId })).toBe(1);
    expect((await admin.admin.dashboard()).openReports).toBe(1);

    await admin.admin.reports.setStatus({ ids: [open.items[0].id], status: "resolved" });
    expect((await admin.admin.reports.list({ status: "open" })).total).toBe(0);
    expect((await admin.admin.reports.list({ status: "resolved" })).items[0]).toMatchObject({
      status: "resolved",
    });

    // Resolved, so the player may report the same question again; reopening the old one then clashes.
    await as({ user: REPORTER }).learner.reportQuestion({ questionId, reason: "typo" });
    await expect(
      admin.admin.reports.setStatus({ ids: [open.items[0].id], status: "open" })
    ).rejects.toMatchObject({ code: "CONFLICT" });

    await expect(as({ user: REPORTER }).admin.reports.list({})).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});

describe("history", () => {
  it("lists only the user's finished attempts, newest first", async () => {
    const who = { user: "u1" };
    const first = await as(who).quiz.start({ categorySlug: "react", count: 5 });

    await play(who, first.attemptId, () => true);

    const second = await as(who).quiz.start({ categorySlug: "css", count: 5 });

    await play(who, second.attemptId, () => false);
    await as(who).quiz.start({ categorySlug: "react", count: 5 }); // unfinished
    await as({ user: "u2" }).quiz.start({ categorySlug: "react", count: 5 });

    const history = await as(who).learner.history({});

    expect(history.total).toBe(2);
    expect(history.items.map((h) => [h.label, h.correct, h.total])).toEqual([
      ["CSS", 0, 2],
      ["React", 5, 5],
    ]);
  });
});

describe("guest claim", () => {
  it("moves a browser's guest attempts and their stats to the account, once", async () => {
    const { attemptId } = await as({ guest: GUEST }).quiz.start({
      categorySlug: "react",
      count: 5,
    });

    await play({ guest: GUEST }, attemptId, (i) => i === 0);

    const signedIn = as({ user: "u9", guest: GUEST });
    const overview = await signedIn.learner.overview();

    expect(overview).toMatchObject({ quizzes: 1, answered: 5, toReview: 4 });

    const { ObjectId } = await import("mongodb");
    const doc = await mongo.db.collection("attempts").findOne({ _id: new ObjectId(attemptId) });

    expect(doc).toMatchObject({ userId: "u9", guestId: GUEST });
    expect(doc!.expiresAt).toBeUndefined();

    // A second claim finds nothing left, so nothing is counted twice.
    await signedIn.learner.overview();
    expect((await stats("u9")).reduce((n, d) => n + d.correctCount + d.wrongCount, 0)).toBe(5);
    expect((await signedIn.quiz.results({ attemptId })).isGuest).toBe(false);
  });
});

describe("concurrent guest claims", () => {
  it("lets every concurrent request see the claimed stats, counted once", async () => {
    const { attemptId } = await as({ guest: GUEST }).quiz.start({
      categorySlug: "react",
      count: 5,
    });

    await play({ guest: GUEST }, attemptId, () => true);

    const signedIn = () => as({ user: "u7", guest: GUEST });
    // A page render and its prefetch, at the same moment.
    const overviews = await Promise.all([1, 2, 3].map(() => signedIn().learner.overview()));

    expect(overviews.map((o) => o.answered)).toEqual([5, 5, 5]);
    expect((await stats("u7")).reduce((n, d) => n + d.correctCount + d.wrongCount, 0)).toBe(5);
  });

  it("takes over a claim left behind by a request that died", async () => {
    const { attemptId } = await as({ guest: GUEST }).quiz.start({
      categorySlug: "react",
      count: 5,
    });
    const { ObjectId } = await import("mongodb");

    await play({ guest: GUEST }, attemptId, () => true);
    await mongo.db
      .collection("attempts")
      .updateOne(
        { _id: new ObjectId(attemptId) },
        { $set: { claimLock: { userId: "ghost", at: new Date(Date.now() - 60_000) } } }
      );

    expect((await as({ user: "u8", guest: GUEST }).learner.overview()).answered).toBe(5);
  });
});
