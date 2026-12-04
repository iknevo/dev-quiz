import { describe, expect, it } from "vitest";

import { CATEGORIES, SEED_FILES, TRACKS } from "./seed-data";
import {
  type ImportRow,
  importFileSchema,
  importRowSchema,
  rowToQuestionFields,
} from "@/features/core/types/import.schema";
import { contentHash } from "@/features/core/utils/content-hash";

const files = SEED_FILES.map(({ name, data }) => {
  const file = importFileSchema.parse(data);

  return {
    name,
    category: file.category,
    rows: file.questions.map((q, i) => {
      const row = importRowSchema.safeParse(q);

      if (!row.success) throw new Error(`${name} #${i}: ${row.error.message}`);

      return row.data;
    }),
  };
});
const rowsOf = (name: string) => files.find((f) => f.name === name)!.rows;
const h5bp = files.filter((f) => f.name.startsWith("h5bp/"));

describe("seed data", () => {
  it("puts every category in a seeded track", () => {
    const tracks = new Set(TRACKS.map((t) => t.slug));

    for (const category of CATEGORIES) expect(tracks, category.slug).toContain(category.track);
  });

  it("names a seeded category in every file", () => {
    const slugs = new Set(CATEGORIES.map((c) => c.slug));

    for (const file of files) expect(slugs, file.name).toContain(file.category);
  });

  it("has no duplicate questions across files", () => {
    const hashes = files.flatMap((f) =>
      f.rows.map(rowToQuestionFields).map((q) => contentHash(q.prompt, q.code?.source))
    );

    expect(new Set(hashes).size).toBe(hashes.length);
  });

  it("explains every answer", () => {
    for (const file of files) {
      for (const row of file.rows) expect(row.explanation.length, row.prompt).toBeGreaterThan(40);
    }
  });
});

describe("react-legacy", () => {
  const rows = rowsOf("react-legacy");

  it("has all 15 legacy questions", () => {
    expect(rows).toHaveLength(15);
  });

  it("keeps the legacy point spread (7 easy, 3 medium, 5 hard)", () => {
    const count = (d: string) => rows.filter((r) => r.difficulty === d).length;

    expect([count("easy"), count("medium"), count("hard")]).toEqual([7, 3, 5]);
  });
});

describe("h5bp", () => {
  const all: ImportRow[] = h5bp.flatMap((f) => f.rows);

  it("gives each of its categories a real quiz's worth of questions", () => {
    for (const file of h5bp) expect(file.rows.length, file.name).toBeGreaterThanOrEqual(5);
    expect(all.length).toBeGreaterThan(150);
  });

  it("links every question to MDN or web.dev", () => {
    for (const row of all) {
      expect(row.references.length, row.prompt).toBeGreaterThan(0);
      for (const ref of row.references) {
        expect(["developer.mozilla.org", "web.dev"], ref.url).toContain(new URL(ref.url).host);
      }
    }
  });

  it("keeps options as plain text (they aren't rendered as markdown)", () => {
    for (const row of all) {
      for (const option of row.options) expect(option, row.prompt).not.toContain("`");
    }
  });

  it("carries the coding questions' snippets", () => {
    const coding = rowsOf("h5bp/javascript").filter((r) => r.tags.includes("coding"));

    expect(coding.length).toBeGreaterThanOrEqual(16);
    expect(coding.every((r) => r.code?.lang === "js")).toBe(true);
  });
});
