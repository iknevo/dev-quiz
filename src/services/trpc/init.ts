import "server-only";

import { TRPCError, initTRPC } from "@trpc/server";
import { cache } from "react";
import superjson from "superjson";
import { ZodError, z } from "zod";

import { auth } from "@/lib/auth";

import { claimGuestAttempts } from "@/features/core/server/user-stats.service";
import { hasRole } from "@/features/core/types/user.types";
import type { Player } from "@/features/quiz/types/attempt.types";
import { GUEST_COOKIE } from "@/features/quiz/types/quiz.constants";

const GUEST_ID = /^[0-9a-f-]{36}$/i;
const GUEST_COOKIE_PATTERN = new RegExp(`(?:^|;\\s*)${GUEST_COOKIE}=([^;]+)`);

/** The guest cookie value, if it's a well-formed UUID. */
function readGuestId(headers: Headers) {
  const match = headers.get("cookie")?.match(GUEST_COOKIE_PATTERN);
  const value = match ? decodeURIComponent(match[1]) : null;

  return value && GUEST_ID.test(value) ? value : null;
}

type Session = Awaited<ReturnType<typeof auth.api.getSession>>;

/**
 * Per-request context: request headers, the Better Auth session (null for
 * guests) and the guest id cookie that keys guest quiz attempts. Server
 * Components pass the session `protect()` already read, so a page costs one
 * session lookup, not two.
 */
export const createTRPCContext = cache(async (opts: { headers: Headers; session?: Session }) => {
  const session =
    opts.session !== undefined
      ? opts.session
      : await auth.api.getSession({ headers: opts.headers });

  return { headers: opts.headers, session, guestId: readGuestId(opts.headers) };
});

export type TRPCContext = Awaited<ReturnType<typeof createTRPCContext>>;

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError: error.cause instanceof ZodError ? z.flattenError(error.cause) : null,
      },
    };
  },
});

export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
export const publicProcedure = t.procedure;

/** Signed-in users only. Narrows `ctx.session` to non-null. */
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session) throw new TRPCError({ code: "UNAUTHORIZED" });

  return next({ ctx: { ...ctx, session: ctx.session } });
});

/** Contributors and admins. */
export const contributorProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!hasRole(ctx.session.user.role, "contributor")) throw new TRPCError({ code: "FORBIDDEN" });

  return next({ ctx });
});

/** Admins only. */
export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.session.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });

  return next({ ctx });
});

/**
 * A signed-in request that still carries the guest cookie claims that
 * browser's guest attempts (and their stats). Idempotent and cheap: one indexed
 * lookup when there's nothing left to claim.
 */
const claimGuestAttemptsMiddleware = t.middleware(async ({ ctx, next }) => {
  if (ctx.session && ctx.guestId) await claimGuestAttempts(ctx.session.user.id, ctx.guestId);

  return next();
});

/** Signed-in learner routes (profile, review): claims guest attempts first. */
export const learnerProcedure = protectedProcedure.use(claimGuestAttemptsMiddleware);

/**
 * Anyone who can play: `ctx.player` is the signed-in user, the guest from the
 * cookie, or null for a guest who hasn't started a quiz yet.
 */
export const playerProcedure = t.procedure
  .use(claimGuestAttemptsMiddleware)
  .use(({ ctx, next }) => {
    const player: Player | null = ctx.session
      ? { userId: ctx.session.user.id, guestId: ctx.guestId }
      : ctx.guestId
        ? { userId: null, guestId: ctx.guestId }
        : null;

    return next({ ctx: { ...ctx, player } });
  });
