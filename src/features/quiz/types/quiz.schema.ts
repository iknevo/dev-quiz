import { z } from "zod";

import { QUIZ_SIZES } from "./quiz.constants";
import { slugSchema } from "@/features/core/types/category.schema";
import { DIFFICULTIES } from "@/features/core/types/content.constants";
import { objectIdSchema } from "@/features/core/types/question.schema";

export const quizSetupSchema = z.object({
  categorySlug: slugSchema,
  count: z.literal([...QUIZ_SIZES]),
  difficulty: z.enum(DIFFICULTIES).nullable().default(null),
  timed: z.boolean().default(false),
});

export type QuizSetup = z.input<typeof quizSetupSchema>;

/** A review of the player's flagged questions, optionally limited to one category. */
export const reviewSetupSchema = z.object({
  categorySlug: slugSchema.nullable().default(null),
  count: z.literal([...QUIZ_SIZES]),
});

export const attemptIdSchema = z.object({ attemptId: objectIdSchema });

export const answerSchema = attemptIdSchema.extend({
  index: z.int().min(0).max(100),
  selected: z.array(z.string().min(1).max(16)).max(6),
});
