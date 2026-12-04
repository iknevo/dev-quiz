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

/** A topic needs this many answers before its accuracy means anything. */
export const WEAK_TOPIC_MIN_ANSWERS = 3;
/** Topics below this accuracy (%) count as weak. */
export const WEAK_TOPIC_BELOW = 80;

/** A tag the player often gets wrong (see getWeakTopics). */
export type WeakTopic = {
  tag: string;
  answered: number;
  accuracy: number;
  /** Topics are per track: its mixed quiz is where the tag gets practised. */
  track: { slug: string; name: string };
};

/** A question the user saved for later. */
export type BookmarkDoc = {
  _id: ObjectId;
  userId: string;
  questionId: ObjectId;
  categoryId: ObjectId;
  createdAt: Date;
};

/** A user can save at most this many questions. */
export const MAX_BOOKMARKS = 500;
