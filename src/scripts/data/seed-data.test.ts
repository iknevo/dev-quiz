import { describe, expect, it } from "vitest";

import { CATEGORIES, PACKS, SEED_FILES, TRACKS } from "./seed-data";
import {
  type ImportRow,
  importFileSchema,
  importRowSchema,
  rowToQuestionFields,
} from "@/features/core/types/import.schema";
import { contentHash } from "@/features/core/utils/content-hash";

const files = SEED_FILES.map(({ name, data, legacy = false }) => {
  const file = importFileSchema.parse(data);

  return {
    name,
    legacy,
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

  it("puts each track's files and categories in its own pack", () => {
    for (const pack of PACKS) {
      const slugs = new Set(pack.categories.map((c) => c.slug));

      for (const category of pack.categories) expect(category.track).toBe(pack.track.slug);
      for (const { name, data } of pack.files) {
        expect(slugs, name).toContain(importFileSchema.parse(data).category);
      }
    }
  });

  it("has unique track and category slugs", () => {
    expect(new Set(TRACKS.map((t) => t.slug)).size).toBe(TRACKS.length);
    expect(new Set(CATEGORIES.map((c) => c.slug)).size).toBe(CATEGORIES.length);
  });

  it("explains every answer", () => {
    for (const file of files) {
      for (const row of file.rows) expect(row.explanation.length, row.prompt).toBeGreaterThan(40);
    }
  });
});

/**
 * Published categories still short of a full quiz (35+ questions across all
 * three difficulties). The top-up phases remove them from this list.
 */
const PENDING_TOP_UP = new Set(["react", "html", "network", "performance", "testing", "web"]);

describe("every category", () => {
  const rowsByCategory = (slug: string) =>
    files.filter((f) => f.category === slug).flatMap((f) => f.rows);

  it("has a full quiz once published, at every difficulty", () => {
    for (const category of CATEGORIES) {
      if (!category.isPublished || PENDING_TOP_UP.has(category.slug)) continue;

      const rows = rowsByCategory(category.slug);

      expect(rows.length, category.slug).toBeGreaterThanOrEqual(35);
      expect(new Set(rows.map((r) => r.difficulty)), category.slug).toEqual(
        new Set(["easy", "medium", "hard"])
      );
    }
  });

  it("doesn't keep listing a category as pending once it's full", () => {
    for (const slug of PENDING_TOP_UP) {
      expect(
        CATEGORIES.map((c) => c.slug),
        slug
      ).toContain(slug);
      expect(
        rowsByCategory(slug).length,
        `${slug} is full: drop it from PENDING_TOP_UP`
      ).toBeLessThan(35);
    }
  });

  it("spreads single-answer keys across positions", () => {
    for (const category of CATEGORIES) {
      const singles = rowsByCategory(category.slug).filter((r) => r.type === "single");

      if (singles.length < 20) continue;

      const counts = new Map<number, number>();

      for (const row of singles) counts.set(row.correct[0], (counts.get(row.correct[0]) ?? 0) + 1);
      for (const [index, count] of counts) {
        expect(count / singles.length, `${category.slug}: option ${index}`).toBeLessThanOrEqual(
          0.4
        );
      }
    }
  });

  it("keeps options as plain text (they aren't rendered as markdown)", () => {
    for (const file of files) {
      for (const row of file.rows) {
        for (const option of row.options)
          expect(option, `${file.name}: ${row.prompt}`).not.toContain("`");
      }
    }
  });
});

/** Files written to AUTHORING.md (everything not marked `legacy`). */
describe("authored packs", () => {
  const authored = PACKS.flatMap((pack) =>
    files
      .filter((f) => !f.legacy && pack.files.some((p) => p.name === f.name))
      .map((f) => ({ ...f, pack }))
  );

  it("tags every question from its category's vocabulary", () => {
    for (const { name, category, rows, pack } of authored) {
      const vocabulary = pack.tags[category!];

      expect(
        vocabulary,
        `${name}: add tags.${category} to the ${pack.track.slug} pack`
      ).toBeDefined();
      for (const row of rows) {
        expect(row.tags.length, row.prompt).toBeGreaterThanOrEqual(1);
        expect(row.tags.length, row.prompt).toBeLessThanOrEqual(4);
        for (const tag of row.tags) expect(vocabulary, `${name}: ${row.prompt}`).toContain(tag);
      }
    }
  });

  it("links every question to its track's official docs", () => {
    for (const { name, rows, pack } of authored) {
      for (const row of rows) {
        expect(row.references.length, row.prompt).toBeGreaterThanOrEqual(1);
        expect(row.references.length, row.prompt).toBeLessThanOrEqual(3);
        for (const ref of row.references) {
          const host = new URL(ref.url).host;
          const allowed = pack.referenceHosts.some((h) => host === h || host.endsWith(`.${h}`));

          expect(allowed, `${name}: ${ref.url}`).toBe(true);
        }
      }
    }
  });

  it("keeps each vocabulary small enough to group weak topics", () => {
    for (const pack of PACKS) {
      for (const [slug, tags] of Object.entries(pack.tags)) {
        expect(tags.length, slug).toBeLessThanOrEqual(16);
        expect(new Set(tags).size, slug).toBe(tags.length);
      }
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

  it("carries the coding questions' snippets", () => {
    const coding = rowsOf("h5bp/javascript").filter((r) => r.tags.includes("coding"));

    expect(coding.length).toBeGreaterThanOrEqual(16);
    expect(coding.every((r) => r.code?.lang === "js")).toBe(true);
  });
});
