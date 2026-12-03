/**
 * Create (or confirm) the app's MongoDB indexes. Safe to run repeatedly.
 *
 *   bun run db:indexes
 */
import { MongoClient } from "mongodb";

import { ensureContentIndexes } from "@/features/core/utils/content-indexes";
import { ensureQuizIndexes } from "@/features/quiz/utils/quiz-indexes";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB ?? "dev-quiz";

if (!uri) {
  console.error("MONGODB_URI is not set (the script reads .env.local).");
  process.exit(1);
}

const client = new MongoClient(uri);

try {
  await ensureContentIndexes(client.db(dbName));
  await ensureQuizIndexes(client.db(dbName));
  console.info(`Indexes are in place on ${dbName}.`);
} finally {
  await client.close();
}
