import type { ObjectId } from "mongodb";

/** One signed-in player's record for one question. Unique on (userId, questionId). */
export type UserQuestionStatsDoc = {
  _id: ObjectId;
  userId: string;
  questionId: ObjectId;
  /** The question's category when it was last answered. */
  categoryId: ObjectId;
  correctCount: number;
  wrongCount: number;
  lastCorrect: boolean;
  /** Set by a wrong answer or a timeout; cleared by the next correct answer. */
  needsReview: boolean;
  lastAnsweredAt: Date;
};
