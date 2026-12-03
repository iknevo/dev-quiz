import { createHash } from "node:crypto";

const normalize = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();

/**
 * Fingerprint used to detect duplicate questions: the normalized prompt plus the
 * normalized code, so "What does this log?" with different snippets stays distinct.
 */
export function contentHash(prompt: string, codeSource?: string | null) {
  return createHash("sha256")
    .update(normalize(prompt))
    .update("\u0000")
    .update(normalize(codeSource ?? ""))
    .digest("hex");
}
