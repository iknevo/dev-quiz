import { describe, expect, it } from "vitest";

import { contrastRatio } from "./contrast";

describe("contrastRatio", () => {
  it("is 21 for black on white and symmetric", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 5);
  });

  it("is 1 for identical colours", () => {
    expect(contrastRatio("#41a6f6", "#41a6f6")).toBe(1);
  });

  it("keeps the Sweetie 16 body text pairs readable (AA)", () => {
    expect(contrastRatio("#f4f4f4", "#1a1c2c")).toBeGreaterThan(4.5); // dark
    expect(contrastRatio("#1a1c2c", "#f4f4f4")).toBeGreaterThan(4.5); // light
    expect(contrastRatio("#1a1c2c", "#41a6f6")).toBeGreaterThan(4.5); // primary (dark)
    expect(contrastRatio("#f4f4f4", "#3b5dc9")).toBeGreaterThan(4.5); // primary (light)
  });
});
