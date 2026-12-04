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

/**
 * "category": a normal quiz, from one category or (with no categoryId) a mixed
 * quiz over one track.
 * "review": built from the player's flagged or saved questions.
 */
export type AttemptMode = "category" | "review";

/** Where a review's questions come from. */
export const REVIEW_SOURCES = ["mistakes", "bookmarks"] as const;
export type ReviewSource = (typeof REVIEW_SOURCES)[number];

export type AttemptDoc = {
  _id: ObjectId;
  userId: string | null;
  guestId: string | null;
  mode: AttemptMode;
  /**
   * The quiz's category. Null for a mixed quiz (every category), or for a
   * review that wasn't limited to one.
   */
  categoryId: ObjectId | null;
  /** A mixed quiz's track. Older mixed attempts (from every category) have none. */
  trackId?: ObjectId | null;
  difficulty: Difficulty | null;
  /** Only questions with this tag. Older attempts have none. */
  tag?: string | null;
  /** Reviews only; older reviews are all "mistakes". */
  reviewSource?: ReviewSource;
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
