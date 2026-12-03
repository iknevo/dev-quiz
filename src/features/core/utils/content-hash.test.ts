import { describe, expect, it } from "vitest";

import { contentHash } from "./content-hash";

describe("contentHash", () => {
  it("ignores case and whitespace differences", () => {
    expect(contentHash("What  is JSX?\n")).toBe(contentHash("what is jsx?"));
  });

  it("tells apart the same prompt with different code", () => {
    expect(contentHash("What does this log?", "console.log(1)")).not.toBe(
      contentHash("What does this log?", "console.log(2)")
    );
  });

  it("treats missing and empty code alike", () => {
    expect(contentHash("Q?", null)).toBe(contentHash("Q?", ""));
  });
});
