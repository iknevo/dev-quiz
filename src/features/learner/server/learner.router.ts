import "server-only";

import { z } from "zod";

import {
  getHistory,
  getOverview,
  getReviewSummary,
  getWeakTopics,
} from "@/features/core/server/player-stats.service";
import { createTRPCRouter, learnerProcedure } from "@/services/trpc/init";

export const learnerRouter = createTRPCRouter({
  overview: learnerProcedure.query(({ ctx }) => getOverview(ctx.session.user.id)),

  history: learnerProcedure
    .input(z.object({ page: z.int().min(1).default(1) }))
    .query(({ ctx, input }) => getHistory(ctx.session.user.id, input.page)),

  weakTopics: learnerProcedure.query(({ ctx }) => getWeakTopics(ctx.session.user.id)),

  reviewSummary: learnerProcedure.query(({ ctx }) => getReviewSummary(ctx.session.user.id)),
});
