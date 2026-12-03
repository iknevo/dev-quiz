/**
 * An in-memory Mongo replica set for integration tests (never Atlas), plus the
 * app modules that read the env, imported only after the env points at it.
 *
 * Vitest gives every test file its own module registry, so each file gets its
 * own replica set and stops it in `afterAll`. Bun's built-in runner (`bun test`)
 * shares one registry across files: `@/lib/db` is evaluated once, so one replica
 * set must serve every file. Under Bun, `stopTestDb()` is a no-op and the preload
 * (src/test/bun-preload.mjs) stops it after the last file.
 */
import { MongoMemoryReplSet } from "mongodb-memory-server";

type TestDb = {
  replSet: MongoMemoryReplSet;
  mongo: typeof import("@/lib/db");
  root: typeof import("@/services/trpc/root");
};

const holder = globalThis as typeof globalThis & {
  __testDb?: Promise<TestDb>;
  __stopTestDb?: () => Promise<void>;
};

async function create(): Promise<TestDb> {
  const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });

  Object.assign(process.env, {
    MONGODB_URI: replSet.getUri(),
    MONGODB_DB: "devquiz-test",
    BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret!",
    BETTER_AUTH_URL: "http://localhost:3123",
    NEXT_PUBLIC_APP_URL: "http://localhost:3123",
    EMAIL_TRANSPORT: "console",
  });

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
  await replSet.stop();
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
