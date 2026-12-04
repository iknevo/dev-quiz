import "server-only";

import { setPasswordSchema } from "../types/auth.schema";
import { authErrorMessage } from "../utils/auth-errors";
import { TRPCError } from "@trpc/server";
import { isAPIError } from "better-auth/api";

import { auth } from "@/lib/auth";

import { createTRPCRouter, protectedProcedure } from "@/services/trpc/init";

export const authRouter = createTRPCRouter({
  /** The signed-in user's public profile. */
  me: protectedProcedure.query(({ ctx }) => {
    const { id, name, email, image, role, emailVerified } = ctx.session.user;

    return { id, name, email, image, role: role ?? "user", emailVerified };
  }),

  /**
   * Adds a password to an account that has none (magic-link or OAuth sign-ups).
   * Better Auth only exposes this endpoint on the server.
   */
  setPassword: protectedProcedure.input(setPasswordSchema).mutation(async ({ ctx, input }) => {
    try {
      await auth.api.setPassword({
        body: { newPassword: input.password },
        headers: ctx.headers,
      });
    } catch (error) {
      if (!isAPIError(error)) throw error;

      throw new TRPCError({
        code: "BAD_REQUEST",
        message: authErrorMessage({ code: error.body?.code, message: error.body?.message }),
      });
    }

    return { ok: true };
  }),
});
