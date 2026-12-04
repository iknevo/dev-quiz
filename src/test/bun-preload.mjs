/**
 * Preload for Bun's built-in runner (`bun test`), mirroring vitest.config.ts:
 * "server-only" throws outside an RSC bundler, so stub it, and skip env
 * validation. `bun run test` (Vitest) doesn't use this file.
 *
 * Bun shares one module registry across test files, and `@/lib/env` reads
 * process.env once, on first import. So the replica set starts here, before
 * any test file loads, and its env is in place whichever file imports
 * `@/lib/env` first. src/test/test-db.ts reuses it.
 */
import { afterAll, mock } from "bun:test";
import { MongoMemoryReplSet } from "mongodb-memory-server";

import { TEST_ENV } from "./test-env.mjs";

mock.module("server-only", () => ({}));

process.env.SKIP_ENV_VALIDATION ??= "1";

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });

Object.assign(process.env, TEST_ENV, { MONGODB_URI: replSet.getUri() });
globalThis.__testReplSet = replSet;

// Preload hooks run once, after the last test file.
afterAll(async () => {
  await globalThis.__stopTestDb?.();
  await replSet.stop();
});
