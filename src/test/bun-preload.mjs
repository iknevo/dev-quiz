/**
 * Preload for Bun's built-in runner (`bun test`), mirroring vitest.config.ts:
 * "server-only" throws outside an RSC bundler, so stub it, and skip env
 * validation. `bun run test` (Vitest) doesn't use this file.
 */
import { afterAll, mock } from "bun:test";

mock.module("server-only", () => ({}));

process.env.SKIP_ENV_VALIDATION ??= "1";

// Bun shares modules across test files, so the integration tests share one
// replica set (src/test/test-db.ts). A preload hook runs once, after the last file.
afterAll(async () => {
  await globalThis.__stopTestDb?.();
});
