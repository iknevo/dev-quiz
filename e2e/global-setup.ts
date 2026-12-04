/**
 * End-to-end environment, never the real Atlas database or Gmail:
 * an in-memory replica set (seeded), a production build, and `next start` on
 * :3123 with emails written to an outbox file instead of being sent.
 * Set E2E_SKIP_BUILD=1 to reuse the last build.
 */
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, openSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { BASE_URL, PORT } from "./constants";

function run(command: string, args: string[], env: NodeJS.ProcessEnv) {
  const result = spawnSync(command, args, { env, stdio: "inherit" });

  if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} failed`);
}

async function waitForServer(server: ChildProcess) {
  for (let i = 0; i < 120; i++) {
    if (server.exitCode !== null) throw new Error("next start exited early");

    try {
      if ((await fetch(BASE_URL)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("next start didn't come up in 60s");
}

export default async function globalSetup() {
  const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const dir = mkdtempSync(path.join(tmpdir(), "devquiz-e2e-"));
  // Explicit values win over .env.local, which Bun and Next also load.
  const overrides = {
    MONGODB_URI: replSet.getUri(),
    MONGODB_DB: "devquiz-e2e",
    BETTER_AUTH_URL: BASE_URL,
    NEXT_PUBLIC_APP_URL: BASE_URL,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? "e2e-secret-e2e-secret-e2e-secret-e2e!",
    EMAIL_TRANSPORT: "console",
    // Specs sign up several users within seconds; sign-up allows 3 per 10 s per IP.
    AUTH_RATE_LIMIT: "off",
    EMAIL_OUTBOX_FILE: path.join(dir, "outbox.jsonl"),
  };
  const env = { ...process.env, ...overrides };

  // Tests read the database and the outbox through these.
  Object.assign(process.env, overrides);

  run("bun", ["src/scripts/seed.ts"], env);
  if (!process.env.E2E_SKIP_BUILD) run("bun", ["run", "build"], env);

  const log = openSync(path.join(dir, "server.log"), "a");
  const server = spawn("bun", ["run", "start", "-p", String(PORT)], {
    env,
    stdio: ["ignore", log, log],
  });

  console.info(`e2e: server log at ${path.join(dir, "server.log")}`);
  await waitForServer(server);

  return async () => {
    server.kill();
    await replSet.stop();
  };
}
