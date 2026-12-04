/**
 * An in-memory Mongo replica set for integration tests (never Atlas), plus the
 * app modules that read the env, imported only after the env points at it.
 *
 * Vitest gives every test file its own module registry, so each file gets its
 * own replica set and stops it in `afterAll`. Bun's built-in runner (`bun test`)
 * shares one registry across files, so src/test/bun-preload.mjs starts a single
 * replica set before any file loads; this reuses it, `stopTestDb()` is a no-op,
 * and the preload stops it after the last file.
 */
import { MongoMemoryReplSet } from "mongodb-memory-server";

import { TEST_ENV } from "./test-env.mjs";

type TestDb = {
  replSet: MongoMemoryReplSet;
  mongo: typeof import("@/lib/db");
  root: typeof import("@/services/trpc/root");
};

const holder = globalThis as typeof globalThis & {
  /** Started by the Bun preload. */
  __testReplSet?: MongoMemoryReplSet;
  __testDb?: Promise<TestDb>;
  __stopTestDb?: () => Promise<void>;
};

async function create(): Promise<TestDb> {
  const replSet =
    holder.__testReplSet ?? (await MongoMemoryReplSet.create({ replSet: { count: 1 } }));

  Object.assign(process.env, TEST_ENV, { MONGODB_URI: replSet.getUri() });

  const mongo = await import("@/lib/db");
  const root = await import("@/services/trpc/root");
  const { ensureContentIndexes } = await import("@/features/core/utils/content-indexes");
  const { ensureQuizIndexes } = await import("@/features/quiz/utils/quiz-indexes");

  await ensureContentIndexes(mongo.db);
  await ensureQuizIndexes(mongo.db);

  return { replSet, mongo, root };
}

async function stop() {
  const pending = holder.__testDb;

  holder.__testDb = undefined;
  if (!pending) return;

  const { replSet, mongo } = await pending;

  await mongo.mongoClient.close();
  // The Bun preload owns its replica set and stops it itself.
  if (replSet !== holder.__testReplSet) await replSet.stop();
}

holder.__stopTestDb = stop;

export function startTestDb() {
  holder.__testDb ??= create();

  return holder.__testDb;
}

export async function stopTestDb() {
  if (process.versions.bun) return;

  await stop();
}
