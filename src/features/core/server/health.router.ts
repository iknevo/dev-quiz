import "server-only";

import { db } from "@/lib/db";

import { createTRPCRouter, publicProcedure } from "@/services/trpc/init";

export const healthRouter = createTRPCRouter({
  ping: publicProcedure.query(async () => {
    const started = Date.now();
    await db.command({ ping: 1 });
    return { ok: true as const, dbLatencyMs: Date.now() - started };
  }),
});
