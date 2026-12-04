/** Fetch reference URLs and report the ones that don't resolve. Used by the seed link checks. */

const CONCURRENCY = 6;
const TIMEOUT_MS = 15_000;
const HEADERS = { "user-agent": "Mozilla/5.0 (compatible; seed-link-check)" };
/** How recent an archived copy must be to vouch for a page on an unreachable host. */
const MAX_SNAPSHOT_AGE_DAYS = 365;

type Result = number | string;

async function status(url: string): Promise<Result> {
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

/**
 * Where a docs site keeps the source of a page, for sites this network can't
 * reach (every request times out). reactnative.dev serves
 * `docs/<id>.md(x)` of facebook/react-native-website at `/docs/<id>`.
 */
const SOURCES: Record<string, (url: URL) => string[]> = {
  "reactnative.dev": (url) => {
    const id = url.pathname.match(/^\/docs\/([\w/-]+?)\/?$/)?.[1];
    const raw = "https://raw.githubusercontent.com/facebook/react-native-website/main/docs";

    return id ? [`${raw}/${id}.md`, `${raw}/${id}.mdx`] : [];
  },
};

/**
 * Confirm a page on an unreachable host: its docs source if we know where that
 * is, otherwise a Wayback Machine capture from the last year.
 */
async function statusOffline(url: string): Promise<Result> {
  for (const source of SOURCES[new URL(url).host]?.(new URL(url)) ?? []) {
    if ((await status(source)) === 200) return 200;
  }

  try {
    // web.archive.org redirects to the capture nearest the given year, or 404s.
    const res = await fetch(`https://web.archive.org/web/${new Date().getFullYear()}/${url}`, {
      method: "HEAD",
      headers: HEADERS,
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS * 2),
    });
    const stamp = res.headers.get("location")?.match(/\/web\/(\d{4})(\d{2})(\d{2})/);

    if (!stamp) return `unreachable, and no archived copy (${res.status})`;

    const captured = Date.UTC(Number(stamp[1]), Number(stamp[2]) - 1, Number(stamp[3]));
    const ageDays = (Date.now() - captured) / 86_400_000;

    return ageDays <= MAX_SNAPSHOT_AGE_DAYS
      ? 200
      : `unreachable, and the newest archived copy is ${Math.round(ageDays)} days old`;
  } catch (error) {
    return `unreachable, and the archive didn't answer (${error instanceof Error ? error.message : error})`;
  }
}

/** The URLs (fragments ignored) that fail twice, with their status or error. */
export async function brokenUrls(urls: Iterable<string>) {
  const queue = [...new Set([...urls].map((u) => u.split("#")[0]))];
  const broken: { url: string; result: Result }[] = [];
  // Hosts that timed out once: skip straight to the offline check for the rest.
  const unreachable = new Set<string>();
  let next = 0;

  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < queue.length) {
        const url = queue[next++];
        const host = new URL(url).host;
        let result: Result = unreachable.has(host) ? "unreachable" : await status(url);

        // One retry for flaky hosts and rate limits.
        if (result !== 200 && !unreachable.has(host)) result = await status(url);
        if (typeof result !== "number") {
          unreachable.add(host);
          result = await statusOffline(url);
        }
        if (typeof result !== "number" || result >= 400) broken.push({ url, result });
      }
    })
  );

  return { checked: queue.length, broken, unreachableHosts: [...unreachable] };
}
