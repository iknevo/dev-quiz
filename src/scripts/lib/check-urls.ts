/** Fetch reference URLs and report the ones that don't resolve. Used by the seed link checks. */

const CONCURRENCY = 6;
const TIMEOUT_MS = 15_000;
const HEADERS = { "user-agent": "Mozilla/5.0 (compatible; seed-link-check)" };

async function status(url: string): Promise<number | string> {
  for (const method of ["HEAD", "GET"] as const) {
    try {
      const res = await fetch(url, {
        method,
        headers: HEADERS,
        redirect: "follow",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });

      await res.body?.cancel();
      // Some servers refuse HEAD; ask again with GET before calling it broken.
      if (res.ok || method === "GET") return res.status;
    } catch (error) {
      if (method === "GET") return error instanceof Error ? error.message : String(error);
    }
  }

  return "unreachable";
}

/** The URLs (fragments ignored) that fail twice, with their status or error. */
export async function brokenUrls(urls: Iterable<string>) {
  const queue = [...new Set([...urls].map((u) => u.split("#")[0]))];
  const broken: { url: string; result: number | string }[] = [];
  let next = 0;

  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < queue.length) {
        const url = queue[next++];
        let result = await status(url);

        // One retry for flaky hosts and rate limits.
        if (result !== 200) result = await status(url);
        if (typeof result !== "number" || result >= 400) broken.push({ url, result });
      }
    })
  );

  return { checked: queue.length, broken };
}
