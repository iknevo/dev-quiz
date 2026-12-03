import "server-only";

import { healthRouter } from "@/features/core/server/health.router";
import { createCallerFactory, createTRPCRouter } from "@/services/trpc/init";

export const appRouter = createTRPCRouter({
  health: healthRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
