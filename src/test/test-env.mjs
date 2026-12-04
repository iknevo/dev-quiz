/**
 * Env for integration tests. `MONGODB_URI` is added once the in-memory replica
 * set is up. Shared by src/test/test-db.ts (Vitest) and src/test/bun-preload.mjs.
 */
export const TEST_ENV = {
  MONGODB_DB: "devquiz-test",
  BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret!",
  BETTER_AUTH_URL: "http://localhost:3123",
  NEXT_PUBLIC_APP_URL: "http://localhost:3123",
  EMAIL_TRANSPORT: "console",
};
