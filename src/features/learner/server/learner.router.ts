import "server-only";

import { z } from "zod";

import {
  bookmarkedIds,
  listBookmarks,
  toggleBookmark,
} from "@/features/core/server/bookmarks.service";
import {
  getHistory,
  getOverview,
  getReviewSummary,
  getWeakTopics,
} from "@/features/core/server/player-stats.service";
import { createReport } from "@/features/core/server/reports.service";
import { objectIdSchema } from "@/features/core/types/question.schema";
import { reportInputSchema } from "@/features/core/types/report.types";
import { createTRPCRouter, learnerProcedure } from "@/services/trpc/init";

const bookmarksRouter = createTRPCRouter({
  /** Save or un-save a question. */
  toggle: learnerProcedure
    .input(z.object({ questionId: objectIdSchema }))
    .mutation(({ ctx, input }) => toggleBookmark(ctx.session.user.id, input.questionId)),

  /** Ids of every saved question, for the toggles. */
  ids: learnerProcedure.query(({ ctx }) => bookmarkedIds(ctx.session.user.id)),

  /** Saved questions that can still be played, newest first. */
  list: learnerProcedure.query(({ ctx }) => listBookmarks(ctx.session.user.id)),
});

export const learnerRouter = createTRPCRouter({
  bookmarks: bookmarksRouter,

  overview: learnerProcedure.query(({ ctx }) => getOverview(ctx.session.user.id)),

  history: learnerProcedure
    .input(z.object({ page: z.int().min(1).default(1) }))
    .query(({ ctx, input }) => getHistory(ctx.session.user.id, input.page)),

  /** Flag a question the player answered as wrong, unclear or mistyped. */
  reportQuestion: learnerProcedure
    .input(reportInputSchema)
    .mutation(({ ctx, input }) => createReport(ctx.session.user.id, input)),

  weakTopics: learnerProcedure.query(({ ctx }) => getWeakTopics(ctx.session.user.id)),

  reviewSummary: learnerProcedure.query(({ ctx }) => getReviewSummary(ctx.session.user.id)),
});
