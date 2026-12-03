import type { ObjectId } from "mongodb";

import type {
  CategoryColor,
  CategoryIconKey,
  Difficulty,
  QuestionType,
} from "@/features/core/types/content.constants";
import type { QuestionCode, QuestionOption } from "@/features/core/types/content.types";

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

export type AttemptDoc = {
  _id: ObjectId;
  userId: string | null;
  guestId: string | null;
  mode: "category";
  categoryId: ObjectId;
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
};

/** Who is playing: a signed-in user, or a guest keyed by the `dq_guest` cookie. */
export type Player = { userId: string; guestId: string | null } | { userId: null; guestId: string };

export type PlayCategory = {
  slug: string;
  name: string;
  icon: CategoryIconKey;
  color: CategoryColor;
};

/** A question as the player sees it before answering: no answer, no explanation. */
export type PlayQuestion = {
  id: string;
  type: QuestionType;
  prompt: string;
  code: QuestionCode | null;
  options: QuestionOption[];
  difficulty: Difficulty;
  points: number;
};

/** What the server reveals once an item is answered. */
export type ItemResult = {
  selected: string[];
  correct: boolean;
  timedOut: boolean;
  correctOptionIds: string[];
  explanation: string;
};

export type PlayItem = {
  index: number;
  question: PlayQuestion;
  /** Epoch ms. */
  servedAt: number;
};

export type AttemptState = {
  id: string;
  category: PlayCategory;
  timed: boolean;
  total: number;
  answered: number;
  score: number;
  maxScore: number;
  finished: boolean;
  /** The served item still waiting for an answer, or the last answered one with its result. */
  current: (PlayItem & { result: ItemResult | null }) | null;
  /** Server clock (epoch ms) so the client can correct the timer for clock skew. */
  serverNow: number;
};
