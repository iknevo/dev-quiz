import "server-only";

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

/**
 * Move this browser's guest attempts to the signed-in user: they lose their
 * expiry, and their answers are replayed into the user's stats. Each attempt is
 * claimed with its own conditional update, so two concurrent requests can't
 * replay the same answers twice. Returns how many attempts were claimed.
 */
export async function claimGuestAttempts(userId: string, guestId: string) {
  const candidates = await attemptsCollection()
    .find({ guestId, userId: null }, { projection: { _id: 1 } })
    .toArray();

  if (candidates.length === 0) return 0;

  const claimed = [];

  for (const { _id } of candidates) {
    const attempt = await attemptsCollection().findOneAndUpdate(
      { _id, userId: null },
      { $set: { userId }, $unset: { expiresAt: "" } },
      { returnDocument: "after" }
    );

    if (attempt) claimed.push(attempt);
  }

  const answered = claimed.flatMap((a) =>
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

  return claimed.length;
}
