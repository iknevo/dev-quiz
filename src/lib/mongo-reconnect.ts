import type { MongoClient } from "mongodb";

const WATCHED = Symbol.for("devquiz.mongo.autoReconnect");

/**
 * The MongoDB driver closes its topology when a connection attempt fails
 * (Atlas unreachable, a DNS hiccup, a paused cluster) and then never
 * reconnects by itself: every later operation throws MongoTopologyClosedError
 * until the process restarts. On a warm serverless instance that means every
 * request fails, long after the database is back.
 *
 * This reconnects whenever the topology closes without `client.close()` being
 * called, at most once per `delayMs`, so a failed attempt retries instead of
 * spinning. Not server-only, so tests can use it with their own client.
 */
export function autoReconnect(client: MongoClient, delayMs = 2000) {
  const watched = client as MongoClient & { [WATCHED]?: true };

  if (watched[WATCHED]) return client;
  watched[WATCHED] = true;

  let closedOnPurpose = false;
  let lastAttempt = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const close = client.close.bind(client);

  client.close = async (...args: Parameters<MongoClient["close"]>) => {
    closedOnPurpose = true;
    if (timer) clearTimeout(timer);
    timer = null;

    return close(...args);
  };

  client.on("topologyClosed", () => {
    if (closedOnPurpose || timer) return;

    timer = setTimeout(
      () => {
        timer = null;
        lastAttempt = Date.now();
        // A failure closes the new topology too, which schedules the next try.
        client.connect().catch((error: unknown) => {
          console.error(
            `[db] MongoDB reconnect failed, retrying: ${error instanceof Error ? error.message : error}`
          );
        });
      },
      Math.max(0, lastAttempt + delayMs - Date.now())
    );
    // Never keep a script or test process alive just to reconnect.
    timer.unref?.();
  });

  return client;
}
