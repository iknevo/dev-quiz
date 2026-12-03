import "server-only";

import { createTRPCRouter, protectedProcedure } from "@/services/trpc/init";

export const authRouter = createTRPCRouter({
  /** The signed-in user's public profile. */
  me: protectedProcedure.query(({ ctx }) => {
    const { id, name, email, image, role, emailVerified } = ctx.session.user;

    return { id, name, email, image, role: role ?? "user", emailVerified };
  }),
});
