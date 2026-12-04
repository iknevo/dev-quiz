import "server-only";

import type { Player } from "../types/attempt.types";
import { GUEST_COOKIE } from "../types/quiz.constants";
import {
  answerSchema,
  attemptIdSchema,
  quizSetupSchema,
  reviewSetupSchema,
} from "../types/quiz.schema";
import { TRPCError } from "@trpc/server";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { env } from "@/lib/env";

import * as attempts from "./attempts.service";
import {
  getMixedCounts,
  getPlayableCategory,
  listPlayableCategories,
  listPlayableTracks,
} from "@/features/core/server/categories.service";
import { getPublishedTrackBySlug, toTrack } from "@/features/core/server/tracks.service";
import { slugSchema } from "@/features/core/types/category.schema";
import {
  createTRPCRouter,
  learnerProcedure,
  playerProcedure,
  publicProcedure,
} from "@/services/trpc/init";

/** A guest's first quiz gets them an id cookie; later quizzes reuse it. */
async function ensurePlayer(player: Player | null): Promise<Player> {
  if (player) return player;

  const guestId = randomUUID();

  (await cookies()).set(GUEST_COOKIE, guestId, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return { userId: null, guestId };
}

export const quizRouter = createTRPCRouter({
  /** The play screen: published tracks with their playable categories. */
  tracks: publicProcedure.query(() => listPlayableTracks()),

  categories: publicProcedure.query(() => listPlayableCategories()),

  category: publicProcedure.input(z.object({ slug: slugSchema })).query(async ({ input }) => {
    const category = await getPlayableCategory(input.slug);

    if (!category) throw new TRPCError({ code: "NOT_FOUND", message: "Category not found" });

    return category;
  }),

  /** A track's mixed quiz: the track and the counts over its playable categories. */
  mixed: publicProcedure.input(z.object({ trackSlug: slugSchema })).query(async ({ input }) => {
    const track = await getPublishedTrackBySlug(input.trackSlug);

    if (!track) throw new TRPCError({ code: "NOT_FOUND", message: "Track not found" });

    return { track: toTrack(track), counts: await getMixedCounts(track._id) };
  }),

  start: playerProcedure
    .input(quizSetupSchema)
    .mutation(async ({ ctx, input }) =>
      attempts.startAttempt(await ensurePlayer(ctx.player), input)
    ),

  /** A quiz of the signed-in player's flagged questions. */
  startReview: learnerProcedure
    .input(reviewSetupSchema)
    .mutation(({ ctx, input }) => attempts.startReview(ctx.session.user.id, input)),

  state: playerProcedure
    .input(attemptIdSchema)
    .query(({ ctx, input }) => attempts.getAttemptState(ctx.player, input.attemptId)),

  next: playerProcedure
    .input(attemptIdSchema)
    .mutation(({ ctx, input }) => attempts.serveNext(ctx.player, input.attemptId)),

  answer: playerProcedure
    .input(answerSchema)
    .mutation(({ ctx, input }) => attempts.answerItem(ctx.player, input)),

  finish: playerProcedure
    .input(attemptIdSchema)
    .mutation(({ ctx, input }) => attempts.finishAttempt(ctx.player, input.attemptId)),

  results: playerProcedure
    .input(attemptIdSchema)
    .query(({ ctx, input }) => attempts.getResults(ctx.player, input.attemptId)),
});
