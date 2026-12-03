export const NETWORK_ERROR = {
  code: "NETWORK_ERROR",
  message: "Can't reach DevQuiz. Check your connection and try again.",
  status: 0,
} as const;

/**
 * Better Auth's client returns `{ data, error }` for failed requests, but
 * *throws* when the request never gets a response (offline, DNS, server down).
 * This turns that throw into the same `{ error }` shape, so callers handle
 * every failure in one place and nothing becomes an unhandled rejection.
 */
export async function authCall<T>(
  call: () => Promise<T>
): Promise<T | { data: null; error: typeof NETWORK_ERROR }> {
  try {
    return await call();
  } catch {
    return { data: null, error: NETWORK_ERROR };
  }
}
