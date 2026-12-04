/**
 * The production failure: the first connection fails, and the driver then
 * throws MongoTopologyClosedError forever. autoReconnect must recover once
 * the server is reachable, and stay quiet after an intentional close().
 */
import { MongoClient } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createServer } from "node:net";
import { afterAll, describe, expect, it } from "vitest";

import { autoReconnect } from "./mongo-reconnect";

/** A port nothing listens on yet. */
const freePort = () =>
  new Promise<number>((resolve) => {
    const server = createServer().listen(0, "127.0.0.1", () => {
      const { port } = server.address() as { port: number };

      server.close(() => resolve(port));
    });
  });

async function eventually(check: () => Promise<unknown>, timeoutMs = 15_000) {
  const end = Date.now() + timeoutMs;

  for (;;) {
    try {
      return await check();
    } catch (error) {
      if (Date.now() > end) throw error;
      await new Promise((r) => setTimeout(r, 100));
    }
  }
}

let server: MongoMemoryServer | undefined;

afterAll(async () => {
  await server?.stop();
});

describe("autoReconnect", () => {
  it("recovers after a failed first connection, and stops after close()", async () => {
    const port = await freePort();
    const client = autoReconnect(
      new MongoClient(`mongodb://127.0.0.1:${port}/?directConnection=true`, {
        serverSelectionTimeoutMS: 300,
      }),
      50
    );
    const ping = () => client.db("x").command({ ping: 1 });

    // Database down: the first operation fails and the driver closes its topology.
    await expect(ping()).rejects.toThrow();

    server = await MongoMemoryServer.create({ instance: { port } });

    // Without autoReconnect this would throw MongoTopologyClosedError forever.
    expect(await eventually(ping)).toMatchObject({ ok: 1 });

    let connects = 0;
    const connect = client.connect.bind(client);

    client.connect = () => {
      connects++;

      return connect();
    };
    await client.close();
    await new Promise((r) => setTimeout(r, 300));
    expect(connects).toBe(0);
  }, 60_000);
});
