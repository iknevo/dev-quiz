import "server-only";

import { adminRouter } from "@/features/admin/server/admin.router";
import { authRouter } from "@/features/auth/server/auth.router";
import { contributeRouter } from "@/features/contribute/server/contribute.router";
import { healthRouter } from "@/features/core/server/health.router";
import { learnerRouter } from "@/features/learner/server/learner.router";
import { quizRouter } from "@/features/quiz/server/quiz.router";
import { createCallerFactory, createTRPCRouter } from "@/services/trpc/init";

export const appRouter = createTRPCRouter({
  admin: adminRouter,
  auth: authRouter,
  contribute: contributeRouter,
  health: healthRouter,
  learner: learnerRouter,
  quiz: quizRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
