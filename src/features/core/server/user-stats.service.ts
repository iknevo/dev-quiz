import "server-only";

import type { AttemptDoc } from "../types/attempt-doc.types";
import type { UserQuestionStatsDoc } from "../types/user-stats.types";
import type { AnyBulkWriteOperation, ObjectId } from "mongodb";

import {
  attemptsCollection,
  questionsCollection,
  userQuestionStatsCollection,
} from "./collections";

export type AnswerRecord = {
  questionId: ObjectId;
  categoryId: ObjectId;
  /** False for a wrong answer and for a timeout. */
  correct: boolean;
  at: Date;
};

function upsertFor(userId: string, a: AnswerRecord): AnyBulkWriteOperation<UserQuestionStatsDoc> {
  return {
    updateOne: {
      filter: { userId, questionId: a.questionId },
      update: {
        $inc: { correctCount: a.correct ? 1 : 0, wrongCount: a.correct ? 0 : 1 },
        // A miss flags the question for review; the next correct answer clears it.
        $set: {
          categoryId: a.categoryId,
          lastCorrect: a.correct,
          needsReview: !a.correct,
          lastAnsweredAt: a.at,
        },
      },
      upsert: true,
    },
  };
}

/** Record one signed-in answer. */
export async function recordAnswer(userId: string, answer: AnswerRecord) {
  await userQuestionStatsCollection().bulkWrite([upsertFor(userId, answer)]);
}

/** Record several answers in time order, so the latest one decides `needsReview`. */
export async function recordAnswers(userId: string, answers: AnswerRecord[]) {
  if (answers.length === 0) return;

  const ordered = [...answers].sort((a, b) => a.at.getTime() - b.at.getTime());

  await userQuestionStatsCollection().bulkWrite(
    ordered.map((a) => upsertFor(userId, a)),
    { ordered: true }
  );
}

/** A claim lock older than this belongs to a request that died mid-claim. */
const CLAIM_LOCK_STALE_MS = 30_000;
/** How long a request waits for another request's claim of the same guest to finish. */
const CLAIM_WAIT_MS = 2_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Move this browser's guest attempts to the signed-in user: they lose their
 * expiry, and their answers are replayed into the user's stats.
 *
 * Several requests can claim at once (a page and its prefetch, two tabs), so:
 * each attempt is locked by one request with a conditional update, its answers
 * are replayed, and only then does it get its `userId`. A request that finds a
 * claim in progress waits for it, so its own reads already include those
 * stats. Returns how many attempts this request claimed.
 */
export async function claimGuestAttempts(userId: string, guestId: string) {
  const candidates = await attemptsCollection()
    .find({ guestId, userId: null }, { projection: { _id: 1 } })
    .toArray();

  if (candidates.length === 0) return 0;

  const locked = [];

  for (const { _id } of candidates) {
    const attempt = await attemptsCollection().findOneAndUpdate(
      {
        _id,
        userId: null,
        $or: [
          { claimLock: { $exists: false } },
          { "claimLock.at": { $lt: new Date(Date.now() - CLAIM_LOCK_STALE_MS) } },
        ],
      },
      { $set: { claimLock: { userId, at: new Date() } } },
      { returnDocument: "after" }
    );

    if (attempt) locked.push(attempt);
  }

  if (locked.length > 0) {
    await replayAnswers(userId, locked);
    await attemptsCollection().updateMany(
      { _id: { $in: locked.map((a) => a._id) } },
      { $set: { userId }, $unset: { expiresAt: "", claimLock: "" } }
    );
  }

  // Another request may be mid-claim for this browser: wait so this request's
  // reads (profile, history) include what it replays.
  for (let waited = 0; waited < CLAIM_WAIT_MS; waited += 50) {
    const pending = await attemptsCollection().countDocuments({
      guestId,
      userId: null,
      claimLock: { $exists: true },
    });

    if (pending === 0) break;
    await sleep(50);
  }

  return locked.length;
}

/** Replay claimed attempts' answers into the user's stats, oldest first. */
async function replayAnswers(userId: string, attempts: AttemptDoc[]) {
  const answered = attempts.flatMap((a) =>
    a.items.filter((i) => i.answeredAt).map((i) => ({ item: i, at: i.answeredAt! }))
  );
  const questions = await questionsCollection()
    .find(
      { _id: { $in: answered.map((a) => a.item.questionId) } },
      { projection: { categoryId: 1 } }
    )
    .toArray();
  const categoryOf = new Map(questions.map((q) => [q._id.toHexString(), q.categoryId]));

  await recordAnswers(
    userId,
    answered.flatMap(({ item, at }) => {
      const categoryId = categoryOf.get(item.questionId.toHexString());

      // A question deleted since the guest answered it has nothing to review.
      return categoryId
        ? [{ questionId: item.questionId, categoryId, correct: item.correct === true, at }]
        : [];
    })
  );
}
