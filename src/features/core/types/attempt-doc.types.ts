import type { ObjectId } from "mongodb";

import type { Difficulty } from "./content.constants";

/**
 * Stored quiz attempts. The quiz feature writes them and the learner feature
 * reads them, so the shape lives in core. View types (what a player sees) stay
 * in features/quiz/types.
 */

export type AttemptItem = {
  questionId: ObjectId;
  /** Option ids in the order this player sees them. */
  optionOrder: string[];
  /** Points at the time the attempt started (difficulty can change later). */
  points: number;
  selected: string[];
  correct: boolean | null;
  timedOut: boolean;
  /** Server time the item was first shown: the basis for the timer and `timeMs`. */
  servedAt: Date | null;
  answeredAt: Date | null;
  timeMs: number | null;
};

export type AttemptStatus = "in_progress" | "finished";

/** "category": a normal quiz. "review": built from the player's flagged questions. */
export type AttemptMode = "category" | "review";

export type AttemptDoc = {
  _id: ObjectId;
  userId: string | null;
  guestId: string | null;
  mode: AttemptMode;
  /** The quiz's category; for a review, the category it was limited to (null for all). */
  categoryId: ObjectId | null;
  difficulty: Difficulty | null;
  timed: boolean;
  items: AttemptItem[];
  score: number;
  maxScore: number;
  status: AttemptStatus;
  startedAt: Date;
  finishedAt: Date | null;
  /** Guests only: the TTL index deletes the attempt at this time. */
  expiresAt?: Date;
  /** Set while a sign-in claims this guest attempt (see claimGuestAttempts). */
  claimLock?: { userId: string; at: Date };
};
