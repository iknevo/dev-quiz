import { z } from "zod";

import { QUIZ_SIZES } from "./quiz.constants";
import { REVIEW_SOURCES } from "@/features/core/types/attempt-doc.types";
import { slugSchema } from "@/features/core/types/category.schema";
import { DIFFICULTIES } from "@/features/core/types/content.constants";
import { objectIdSchema, tagSchema } from "@/features/core/types/question.schema";

/**
 * A new quiz: one category, or a mixed quiz over one track's categories.
 * Exactly one of `categorySlug` and `trackSlug` is set.
 */
export const quizSetupSchema = z
  .object({
    categorySlug: slugSchema.nullable(),
    trackSlug: slugSchema.nullable().default(null),
    tag: tagSchema.nullable().default(null),
    count: z.literal([...QUIZ_SIZES]),
    difficulty: z.enum(DIFFICULTIES).nullable().default(null),
    timed: z.boolean().default(false),
  })
  .refine((s) => (s.categorySlug === null) !== (s.trackSlug === null), {
    path: ["trackSlug"],
    message: "Pick a category, or a track for a mixed quiz",
  });

export type QuizSetup = z.input<typeof quizSetupSchema>;

/**
 * A review of the player's flagged ("mistakes") or saved ("bookmarks")
 * questions, optionally limited to one category.
 */
export const reviewSetupSchema = z.object({
  categorySlug: slugSchema.nullable().default(null),
  source: z.enum(REVIEW_SOURCES).default("mistakes"),
  count: z.literal([...QUIZ_SIZES]),
});

export const attemptIdSchema = z.object({ attemptId: objectIdSchema });

export const answerSchema = attemptIdSchema.extend({
  index: z.int().min(0).max(100),
  selected: z.array(z.string().min(1).max(16)).max(6),
});
