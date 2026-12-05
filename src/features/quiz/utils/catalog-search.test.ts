import { describe, expect, it } from "vitest";

import { matchesQuery } from "./catalog-search";

describe("matchesQuery", () => {
  it("matches everything for an empty query", () => {
    expect(matchesQuery("  ", ["React"])).toBe(true);
  });

  it("ignores case, spaces and punctuation", () => {
    expect(matchesQuery("nest js", ["Express & NestJS"])).toBe(true);
    expect(matchesQuery("NODEJS", ["Node.js"])).toBe(true);
    expect(matchesQuery("next.js", ["Next.js"])).toBe(true);
  });

  it("matches words in any order and across fields", () => {
    expect(matchesQuery("flutter state", ["Flutter", "State management"])).toBe(true);
    expect(matchesQuery("management state", ["State management"])).toBe(true);
  });

  it("ignores accents", () => {
    expect(matchesQuery("resume", ["Résumé tips"])).toBe(true);
  });

  it("needs every word to appear", () => {
    expect(matchesQuery("flutter redis", ["Flutter", "State management"])).toBe(false);
    expect(matchesQuery("kotlin", ["Node.js", "The event loop"])).toBe(false);
  });

  it("skips missing fields", () => {
    expect(matchesQuery("vue", ["Vue", null, undefined])).toBe(true);
  });
});
