import type { z } from "zod";

import type { quizSetupSchema, reviewSetupSchema } from "./quiz.schema";
import type { AttemptMode } from "@/features/core/types/attempt-doc.types";
import type { Difficulty, QuestionType } from "@/features/core/types/content.constants";
import type {
  QuestionCode,
  QuestionOption,
  QuestionReference,
} from "@/features/core/types/content.types";
import type { AttemptLabel } from "@/features/core/utils/attempt-label";

/** Who is playing: a signed-in user, or a guest keyed by the `dq_guest` cookie. */
export type Player = { userId: string; guestId: string | null } | { userId: null; guestId: string };

/** The HUD and results label: the category, or "Mixed", "Review mistakes", … */
export type PlayCategory = AttemptLabel;

/** What "Play again" sends to start the same kind of quiz. */
export type QuizReplay =
  | { kind: "quiz"; input: z.input<typeof quizSetupSchema> }
  | { kind: "review"; input: z.input<typeof reviewSetupSchema> };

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
  references: QuestionReference[];
};

export type PlayItem = {
  index: number;
  question: PlayQuestion;
  /** Epoch ms. */
  servedAt: number;
};

export type AttemptState = {
  id: string;
  mode: AttemptMode;
  category: PlayCategory;
  timed: boolean;
  total: number;
  answered: number;
  score: number;
  maxScore: number;
  finished: boolean;
  /** Guests can't save or report questions. */
  isGuest: boolean;
  /** The served item still waiting for an answer, or the last answered one with its result. */
  current: (PlayItem & { result: ItemResult | null }) | null;
  /** Server clock (epoch ms) so the client can correct the timer for clock skew. */
  serverNow: number;
};
