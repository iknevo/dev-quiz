import type { Db } from "mongodb";

/** Indexes for quiz attempts. Not server-only: scripts and tests call it with their own `Db`. */
export async function ensureQuizIndexes(db: Db) {
  await db.collection("attempts").createIndexes([
    { key: { userId: 1, startedAt: -1 }, name: "user_recent" },
    { key: { guestId: 1 }, name: "guest" },
    // Only guest attempts have `expiresAt`; Mongo deletes them once it passes.
    { key: { expiresAt: 1 }, name: "guest_ttl", expireAfterSeconds: 0 },
  ]);
}
