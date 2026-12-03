import { describe, expect, it } from "vitest";

import legacy from "./react-legacy.json";
import {
  importFileSchema,
  importRowSchema,
  rowToQuestionFields,
} from "@/features/core/types/import.schema";
import { contentHash } from "@/features/core/utils/content-hash";

describe("react-legacy seed data", () => {
  const file = importFileSchema.parse(legacy);
  const rows = file.questions.map((q) => importRowSchema.parse(q));

  it("has all 15 legacy questions, each with an explanation", () => {
    expect(rows).toHaveLength(15);
    expect(rows.every((r) => r.explanation.length > 40)).toBe(true);
  });

  it("keeps the legacy point spread (7 easy, 3 medium, 5 hard)", () => {
    const count = (d: string) => rows.filter((r) => r.difficulty === d).length;

    expect([count("easy"), count("medium"), count("hard")]).toEqual([7, 3, 5]);
  });

  it("has no duplicates", () => {
    const hashes = rows.map(rowToQuestionFields).map((f) => contentHash(f.prompt, f.code?.source));

    expect(new Set(hashes).size).toBe(hashes.length);
  });
});
