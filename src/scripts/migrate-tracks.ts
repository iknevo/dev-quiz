/**
 * One-off for databases from before tracks: create the "Web development"
 * track and put every category without a track in it. Idempotent, and safe to
 * run before deploying (older code ignores `trackId`).
 *
 *   bun run db:migrate:tracks
 */
import { MongoClient } from "mongodb";

import { ensureContentIndexes } from "@/features/core/utils/content-indexes";
import { migrateTracks } from "@/features/core/utils/migrate-tracks";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB ?? "dev-quiz";

if (!uri) {
  console.error("MONGODB_URI is not set (the script reads .env.local).");
  process.exit(1);
}

const client = new MongoClient(uri);

try {
  const db = client.db(dbName);

  await ensureContentIndexes(db);

  const { categoriesMoved } = await migrateTracks(db);

  console.info(
    categoriesMoved
      ? `Moved ${categoriesMoved} categor${categoriesMoved === 1 ? "y" : "ies"} into "Web development" on ${dbName}.`
      : `Every category on ${dbName} already has a track.`
  );
} finally {
  await client.close();
}
