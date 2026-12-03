/**
 * Only allow same-site relative paths as post-auth redirects
 * (blocks `//evil.com`, `https://…` and `/\evil.com`).
 */
export function safeRedirect(target: string | null | undefined, fallback = "/") {
  if (!target || !target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) {
    return fallback;
  }

  return target;
}
