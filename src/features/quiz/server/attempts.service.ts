import "server-only";

import type {
  AttemptState,
  ItemResult,
  PlayCategory,
  PlayItem,
  PlayQuestion,
  Player,
  QuizReplay,
} from "../types/attempt.types";
import {
  GUEST_ATTEMPT_TTL_MS,
  QUIZ_SIZES,
  type QuizSize,
  TIME_GRACE_S,
  TIME_LIMIT_S,
} from "../types/quiz.constants";
import type { quizSetupSchema, reviewSetupSchema } from "../types/quiz.schema";
import { grade, missedOptionIds } from "../utils/grading";
import { shuffle } from "../utils/shuffle";
import { TRPCError } from "@trpc/server";
import { type Filter, ObjectId } from "mongodb";
import type { z } from "zod";

import {
  getPlayableCategoryDoc,
  playableCategoryIds,
} from "@/features/core/server/categories.service";
import {
  attemptsCollection,
  bookmarksCollection,
  categoriesCollection,
  oid,
  questionsCollection,
  tracksCollection,
  userQuestionStatsCollection,
} from "@/features/core/server/collections";
import { getPublishedTrackBySlug } from "@/features/core/server/tracks.service";
import { recordAnswer } from "@/features/core/server/user-stats.service";
import type { AttemptDoc, AttemptItem } from "@/features/core/types/attempt-doc.types";
import { POINTS } from "@/features/core/types/content.constants";
import type { QuestionDoc, QuestionReference } from "@/features/core/types/content.types";
import { attemptLabel } from "@/features/core/utils/attempt-label";

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: "Quiz not found" });

/**
 * Attempts a player may open. A signed-in user also keeps access to the guest
 * attempts made in this browser (for example a quiz started before signing in).
 * A miss is always NOT_FOUND, so nobody learns that someone else's attempt exists.
 */
function ownedBy(player: Player): Filter<AttemptDoc> {
  const asGuest = player.guestId ? [{ guestId: player.guestId, userId: null }] : [];

  return player.userId ? { $or: [{ userId: player.userId }, ...asGuest] } : asGuest[0];
}

async function loadAttempt(player: Player | null, attemptId: string) {
  if (!player) throw notFound();

  const attempt = await attemptsCollection().findOne({ _id: oid(attemptId), ...ownedBy(player) });

  if (!attempt) throw notFound();

  return attempt;
}

/** What the HUD and results show for an attempt; see `attemptLabel`. */
async function labelFor(attempt: AttemptDoc): Promise<PlayCategory> {
  const [category, track] = await Promise.all([
    attempt.categoryId ? categoriesCollection().findOne({ _id: attempt.categoryId }) : null,
    attempt.trackId ? tracksCollection().findOne({ _id: attempt.trackId }) : null,
  ]);

  return attemptLabel(attempt, category, track);
}

/**
 * The setup that "Play again" sends to start the same kind of quiz, or null
 * when that's no longer possible (its category or track was deleted, or it's
 * an older mixed quiz from before tracks).
 */
function replayFor(attempt: AttemptDoc, label: PlayCategory): QuizReplay | null {
  const count: QuizSize = QUIZ_SIZES.find((n) => n >= attempt.items.length) ?? 20;

  if (attempt.mode === "review") {
    return {
      kind: "review",
      input: {
        categorySlug: label.slug || null,
        count,
        source: attempt.reviewSource ?? "mistakes",
      },
    };
  }

  if (attempt.categoryId && !label.slug) return null;
  if (!attempt.categoryId && !label.trackSlug) return null;

  return {
    kind: "quiz",
    input: {
      categorySlug: label.slug || null,
      trackSlug: attempt.categoryId ? null : label.trackSlug || null,
      count,
      difficulty: attempt.difficulty,
      tag: attempt.tag ?? null,
      timed: attempt.timed,
    },
  };
}

/** The question as shown before answering: options in the player's order, no answer. */
function toPlayQuestion(q: QuestionDoc, item: AttemptItem): PlayQuestion {
  const byId = new Map(q.options.map((o) => [o.id, o]));

  return {
    id: q._id.toHexString(),
    type: q.type,
    prompt: q.prompt,
    code: q.code,
    options: item.optionOrder.flatMap((id) => {
      const option = byId.get(id);

      return option ? [option] : [];
    }),
    difficulty: q.difficulty,
    points: item.points,
  };
}

const toResult = (q: QuestionDoc, item: AttemptItem): ItemResult => ({
  selected: item.selected,
  correct: item.correct ?? false,
  timedOut: item.timedOut,
  correctOptionIds: q.correctOptionIds,
  explanation: q.explanation,
  references: q.references ?? [],
});

async function questionFor(item: AttemptItem) {
  const question = await questionsCollection().findOne({ _id: item.questionId });

  if (!question) {
    throw new TRPCError({ code: "NOT_FOUND", message: "This question was removed from the bank" });
  }

  return question;
}

// ---------------------------------------------------------------- start

export async function startAttempt(player: Player, setup: z.output<typeof quizSetupSchema>) {
  const category = setup.categorySlug ? await getPlayableCategoryDoc(setup.categorySlug) : null;

  if (setup.categorySlug && !category) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Category not found" });
  }

  // A mixed quiz draws from one track's playable categories.
  const track = setup.trackSlug ? await getPublishedTrackBySlug(setup.trackSlug) : null;

  if (setup.trackSlug && !track) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Track not found" });
  }

  const categoryMatch = category ? category._id : { $in: await playableCategoryIds(track!._id) };

  const picked = await questionsCollection()
    .aggregate<PickedQuestion>([
      {
        $match: {
          categoryId: categoryMatch,
          status: "published",
          ...(setup.difficulty ? { difficulty: setup.difficulty } : {}),
          ...(setup.tag ? { tags: setup.tag } : {}),
        },
      },
      { $sample: { size: setup.count } },
      { $project: { type: 1, options: 1, difficulty: 1 } },
    ])
    .toArray();

  if (picked.length === 0) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "No published questions match that setup yet",
    });
  }

  return insertAttempt(player, picked, {
    mode: "category",
    categoryId: category?._id ?? null,
    trackId: category ? null : track!._id,
    difficulty: setup.difficulty,
    tag: setup.tag,
    timed: setup.timed,
  });
}

type PickedQuestion = Pick<QuestionDoc, "_id" | "type" | "options" | "difficulty">;

/** Build the items (shuffled options, points) and store a new attempt. */
async function insertAttempt(
  player: Player,
  picked: PickedQuestion[],
  setup: Pick<
    AttemptDoc,
    "mode" | "categoryId" | "trackId" | "difficulty" | "timed" | "tag" | "reviewSource"
  >
) {
  const items: AttemptItem[] = picked.map((q) => {
    const ids = q.options.map((o) => o.id);

    return {
      questionId: q._id,
      // True/False reads oddly reversed, so only real choices get shuffled.
      optionOrder: q.type === "true_false" ? ids : shuffle(ids),
      points: POINTS[q.difficulty],
      selected: [],
      correct: null,
      timedOut: false,
      servedAt: null,
      answeredAt: null,
      timeMs: null,
    };
  });
  const now = new Date();
  const doc: AttemptDoc = {
    _id: new ObjectId(),
    userId: player.userId,
    guestId: player.userId ? null : player.guestId,
    ...setup,
    items,
    score: 0,
    maxScore: items.reduce((sum, item) => sum + item.points, 0),
    status: "in_progress",
    startedAt: now,
    finishedAt: null,
    ...(player.userId ? {} : { expiresAt: new Date(now.getTime() + GUEST_ATTEMPT_TTL_MS) }),
  };

  await attemptsCollection().insertOne(doc);

  return { attemptId: doc._id.toHexString() };
}

/**
 * A review quiz: up to `count` of the user's flagged questions (or, for
 * source "bookmarks", saved ones) that are still published in a published
 * category, optionally limited to one category.
 */
export async function startReview(userId: string, setup: z.output<typeof reviewSetupSchema>) {
  const category = setup.categorySlug ? await getPlayableCategoryDoc(setup.categorySlug) : null;

  if (setup.categorySlug && !category) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Category not found" });
  }

  const inCategory = category ? { categoryId: category._id } : {};
  const [candidates, published] = await Promise.all([
    setup.source === "bookmarks"
      ? bookmarksCollection()
          .find({ userId, ...inCategory }, { projection: { questionId: 1 } })
          .toArray()
      : userQuestionStatsCollection()
          .find({ userId, needsReview: true, ...inCategory }, { projection: { questionId: 1 } })
          .toArray(),
    playableCategoryIds(),
  ]);
  const picked = await questionsCollection()
    .aggregate<PickedQuestion>([
      {
        $match: {
          _id: { $in: candidates.map((c) => c.questionId) },
          status: "published",
          categoryId: { $in: published },
        },
      },
      { $sample: { size: setup.count } },
      { $project: { type: 1, options: 1, difficulty: 1 } },
    ])
    .toArray();

  if (picked.length === 0) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message:
        setup.source === "bookmarks" ? "No saved questions to play" : "Nothing to review right now",
    });
  }

  return insertAttempt({ userId, guestId: null }, picked, {
    mode: "review",
    categoryId: category?._id ?? null,
    difficulty: null,
    tag: null,
    reviewSource: setup.source,
    timed: false,
  });
}

// ---------------------------------------------------------------- play

export async function getAttemptState(
  player: Player | null,
  attemptId: string
): Promise<AttemptState> {
  const attempt = await loadAttempt(player, attemptId);
  const answered = attempt.items.filter((i) => i.answeredAt).length;

  // Waiting item first; otherwise the last answered one, so a reload shows its explanation again.
  let index = attempt.items.findIndex((i) => i.servedAt && !i.answeredAt);

  if (index === -1) index = attempt.items.findLastIndex((i) => i.answeredAt);

  let current: AttemptState["current"] = null;

  if (index !== -1) {
    const item = attempt.items[index];
    const question = await questionFor(item);

    current = {
      index,
      question: toPlayQuestion(question, item),
      servedAt: item.servedAt!.getTime(),
      result: item.answeredAt ? toResult(question, item) : null,
    };
  }

  return {
    id: attempt._id.toHexString(),
    mode: attempt.mode,
    category: await labelFor(attempt),
    timed: attempt.timed,
    total: attempt.items.length,
    answered,
    score: attempt.score,
    maxScore: attempt.maxScore,
    finished: attempt.status === "finished",
    isGuest: attempt.userId === null,
    current,
    serverNow: Date.now(),
  };
}

/**
 * Serve the next item. Idempotent: an item already served and still unanswered
 * is returned as is, so reloading the page doesn't restart its timer.
 * Returns null when every item has been served.
 */
export async function serveNext(
  player: Player | null,
  attemptId: string
): Promise<(PlayItem & { serverNow: number }) | null> {
  const attempt = await loadAttempt(player, attemptId);

  if (attempt.status !== "in_progress") return null;

  let index = attempt.items.findIndex((i) => i.servedAt && !i.answeredAt);

  if (index === -1) {
    index = attempt.items.findIndex((i) => !i.servedAt);

    if (index === -1) return null;

    const servedAt = new Date();
    const { modifiedCount } = await attemptsCollection().updateOne(
      { _id: attempt._id, [`items.${index}.servedAt`]: null },
      { $set: { [`items.${index}.servedAt`]: servedAt } }
    );

    // Lost a race with another tab: re-read and return what that tab served.
    if (modifiedCount === 0) return serveNext(player, attemptId);

    attempt.items[index].servedAt = servedAt;
  }

  const item = attempt.items[index];
  const question = await questionFor(item);

  return {
    index,
    question: toPlayQuestion(question, item),
    servedAt: item.servedAt!.getTime(),
    serverNow: Date.now(),
  };
}

const LIMIT_MS = TIME_LIMIT_S * 1000;

/**
 * Grade one item on the server. A second answer is refused atomically. In timed
 * mode an answer past the limit (plus grace) counts as a timeout, and so does the
 * client's empty "time's up" answer.
 */
export async function answerItem(
  player: Player | null,
  input: { attemptId: string; index: number; selected: string[] }
) {
  const attempt = await loadAttempt(player, input.attemptId);
  const item = attempt.items[input.index];

  if (attempt.status !== "in_progress") {
    throw new TRPCError({ code: "PRECONDITION_FAILED", message: "This quiz is already finished" });
  }
  if (!item) throw new TRPCError({ code: "BAD_REQUEST", message: "No such question in this quiz" });
  if (!item.servedAt) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "That question hasn't been shown yet",
    });
  }
  if (item.answeredAt) throw new TRPCError({ code: "CONFLICT", message: "Already answered" });

  const question = await questionFor(item);
  const now = new Date();
  const elapsed = now.getTime() - item.servedAt.getTime();
  const selected = [...new Set(input.selected)].filter((id) => item.optionOrder.includes(id));

  if (selected.length === 0 && !attempt.timed) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Pick an option first" });
  }

  const timedOut =
    attempt.timed &&
    (elapsed > LIMIT_MS + TIME_GRACE_S * 1000 ||
      (selected.length === 0 && elapsed >= LIMIT_MS - 1000));
  const correct = !timedOut && grade(question.type, question.correctOptionIds, selected);
  const gained = correct ? item.points : 0;
  const { modifiedCount } = await attemptsCollection().updateOne(
    { _id: attempt._id, status: "in_progress", [`items.${input.index}.answeredAt`]: null },
    {
      $set: {
        [`items.${input.index}.selected`]: timedOut ? [] : selected,
        [`items.${input.index}.correct`]: correct,
        [`items.${input.index}.timedOut`]: timedOut,
        [`items.${input.index}.answeredAt`]: now,
        [`items.${input.index}.timeMs`]: elapsed,
      },
      $inc: { score: gained },
    }
  );

  if (modifiedCount === 0) throw new TRPCError({ code: "CONFLICT", message: "Already answered" });

  // Feeds the admin's accuracy column. Timeouts say little about the question, so they're left out.
  if (!timedOut) {
    await questionsCollection().updateOne(
      { _id: question._id },
      { $inc: { "stats.answered": 1, "stats.correct": correct ? 1 : 0 } }
    );
  }

  // The player's own record. Here a timeout counts as a miss: they didn't know it in time.
  if (attempt.userId) {
    await recordAnswer(attempt.userId, {
      questionId: question._id,
      categoryId: question.categoryId,
      correct,
      at: now,
    });
  }

  return {
    index: input.index,
    score: attempt.score + gained,
    isLast: attempt.items.every((it, i) => i === input.index || it.answeredAt),
    result: toResult(question, {
      ...item,
      selected: timedOut ? [] : selected,
      correct,
      timedOut,
    }),
  };
}

export async function finishAttempt(player: Player | null, attemptId: string) {
  const attempt = await loadAttempt(player, attemptId);

  if (attempt.status === "in_progress") {
    await attemptsCollection().updateOne(
      { _id: attempt._id, status: "in_progress" },
      { $set: { status: "finished", finishedAt: new Date() } }
    );
  }

  return { attemptId };
}

// ---------------------------------------------------------------- results

export type ResultItem = {
  index: number;
  question: PlayQuestion & { tags: string[] };
  /** "skipped": never answered (quit early, or not reached). */
  outcome: "correct" | "wrong" | "timed_out" | "skipped";
  selected: string[];
  correctOptionIds: string[];
  missedOptionIds: string[];
  explanation: string;
  references: QuestionReference[];
  timeMs: number | null;
};

export async function getResults(player: Player | null, attemptId: string) {
  const attempt = await loadAttempt(player, attemptId);

  if (attempt.status !== "finished") {
    throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Finish the quiz to see results" });
  }

  const [category, questions] = await Promise.all([
    labelFor(attempt),
    questionsCollection()
      .find({ _id: { $in: attempt.items.map((i) => i.questionId) } })
      .toArray(),
  ]);
  const byId = new Map(questions.map((q) => [q._id.toHexString(), q]));

  const items: ResultItem[] = attempt.items.flatMap((item, index) => {
    const question = byId.get(item.questionId.toHexString());

    if (!question) return [];

    return [
      {
        index,
        question: { ...toPlayQuestion(question, item), tags: question.tags },
        outcome: !item.answeredAt
          ? "skipped"
          : item.timedOut
            ? "timed_out"
            : item.correct
              ? "correct"
              : "wrong",
        selected: item.selected,
        correctOptionIds: question.correctOptionIds,
        missedOptionIds: missedOptionIds(question.correctOptionIds, item.selected),
        explanation: question.explanation,
        references: question.references ?? [],
        timeMs: item.timeMs,
      },
    ];
  });

  return {
    id: attempt._id.toHexString(),
    mode: attempt.mode,
    reviewSource: attempt.mode === "review" ? (attempt.reviewSource ?? "mistakes") : null,
    category,
    replay: replayFor(attempt, category),
    score: attempt.score,
    maxScore: attempt.maxScore,
    correct: items.filter((i) => i.outcome === "correct").length,
    total: attempt.items.length,
    durationMs: (attempt.finishedAt ?? new Date()).getTime() - attempt.startedAt.getTime(),
    isGuest: attempt.userId === null,
    items,
  };
}

export type AttemptResults = Awaited<ReturnType<typeof getResults>>;
