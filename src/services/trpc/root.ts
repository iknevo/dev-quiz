import "server-only";

import { authRouter } from "@/features/auth/server/auth.router";
import { healthRouter } from "@/features/core/server/health.router";
import { createCallerFactory, createTRPCRouter } from "@/services/trpc/init";

export const appRouter = createTRPCRouter({
  auth: authRouter,
  health: healthRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
