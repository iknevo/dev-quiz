/**
 * Forgiving text search for the play screen. Case, accents, spaces and
 * punctuation don't count ("nest js" finds "NestJS", "nodejs" finds
 * "Node.js"), and the words of a query may match in any order and across the
 * given fields ("flutter state" finds Flutter's State management).
 */
export function matchesQuery(query: string, fields: readonly (string | null | undefined)[]) {
  const words = normalize(query).split(" ").filter(Boolean);

  if (words.length === 0) return true;

  const haystack = normalize(fields.filter(Boolean).join(" ")).replaceAll(" ", "");

  return haystack.includes(words.join("")) || words.every((word) => haystack.includes(word));
}

function normalize(text: string) {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
