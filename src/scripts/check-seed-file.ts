/**
 * Check one question file against AUTHORING.md while it's being written,
 * before its pack is registered in seed-data.ts (so `bun run test` can't see it
 * yet). Errors fail; warnings are for a human to judge.
 *
 *   bun run seed:check flutter/dart.json
 *   bun run seed:check flutter/dart.json --links
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { SeedPack } from "./data/pack";
import { PACKS } from "./data/seed-data";
import { brokenUrls } from "./lib/check-urls";
import {
  type ImportRow,
  importFileSchema,
  importRowSchema,
  rowToQuestionFields,
} from "@/features/core/types/import.schema";
import { contentHash } from "@/features/core/utils/content-hash";

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "data");
const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith("--"));

if (!target) {
  console.error("Usage: bun run seed:check <track>/<category>.json [--links]");
  process.exit(1);
}

const relative = path.relative(DATA_DIR, path.resolve(DATA_DIR, target));
const [trackDir] = relative.split(path.sep);
const errors: string[] = [];
const warnings: string[] = [];

const pack = (await import(path.join(DATA_DIR, trackDir, "index.ts")).then(
  (m: Record<string, unknown>) => Object.values(m).find((v) => isPack(v))
)) as SeedPack | undefined;

function isPack(value: unknown): value is SeedPack {
  return typeof value === "object" && value !== null && "track" in value && "tags" in value;
}

if (!pack) {
  console.error(`No pack exported from ${trackDir}/index.ts`);
  process.exit(1);
}

const file = importFileSchema.parse(
  JSON.parse(await readFile(path.join(DATA_DIR, relative), "utf8"))
);
const slug = file.category ?? "";
const category = pack.categories.find((c) => c.slug === slug);
const vocabulary = pack.tags[slug];

if (!category) errors.push(`category "${slug}" isn't in the ${pack.track.slug} pack`);
if (!vocabulary) errors.push(`the ${pack.track.slug} pack has no tags.${slug}`);

const rows: ImportRow[] = [];

for (const [i, raw] of file.questions.entries()) {
  const parsed = importRowSchema.safeParse(raw);

  if (parsed.success) rows.push(parsed.data);
  else
    errors.push(
      `#${i}: ${parsed.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ")}`
    );
}

// Hashes of every other seed question: registered packs plus files on disk in this track.
const otherHashes = new Map<string, string>();
const hashOf = (row: ImportRow) => {
  const q = rowToQuestionFields(row);

  return contentHash(q.prompt, q.code?.source);
};

// Questions other registered files already give this category (e.g. legacy files a top-up adds to).
let alreadyInCategory = 0;

for (const p of PACKS) {
  for (const f of p.files) {
    // Once its pack is registered, the file being checked is in PACKS too.
    if (`${f.name}.json` === relative) continue;
    if (importFileSchema.parse(f.data).category === slug) {
      alreadyInCategory += importFileSchema.parse(f.data).questions.length;
    }

    for (const raw of importFileSchema.parse(f.data).questions) {
      const r = importRowSchema.safeParse(raw);

      if (r.success) otherHashes.set(hashOf(r.data), f.name);
    }
  }
}

for (const name of await readdir(path.join(DATA_DIR, trackDir))) {
  if (!name.endsWith(".json") || path.join(trackDir, name) === relative) continue;

  const other = importFileSchema.safeParse(
    JSON.parse(await readFile(path.join(DATA_DIR, trackDir, name), "utf8"))
  );

  if (!other.success) continue;
  for (const raw of other.data.questions) {
    const r = importRowSchema.safeParse(raw);

    if (r.success) otherHashes.set(hashOf(r.data), `${trackDir}/${name}`);
  }
}

const seen = new Set<string>();
const label = (i: number, row: ImportRow) => `#${i} "${row.prompt.slice(0, 50)}"`;

for (const [i, row] of rows.entries()) {
  const at = label(i, row);
  const hash = hashOf(row);

  if (seen.has(hash)) errors.push(`${at}: duplicate prompt in this file`);
  if (otherHashes.has(hash) && otherHashes.get(hash) !== relative) {
    errors.push(`${at}: duplicate of a question in ${otherHashes.get(hash)}`);
  }
  seen.add(hash);

  if (row.explanation.length <= 40) errors.push(`${at}: explanation too short`);
  if (row.tags.length < 1 || row.tags.length > 4) errors.push(`${at}: use 1 to 4 tags`);
  for (const tag of row.tags) {
    if (vocabulary && !vocabulary.includes(tag))
      errors.push(`${at}: tag "${tag}" isn't in tags.${slug}`);
  }
  if (row.references.length < 1 || row.references.length > 3)
    errors.push(`${at}: use 1 to 3 references`);
  for (const ref of row.references) {
    const host = new URL(ref.url).host;

    if (!pack.referenceHosts.some((h) => host === h || host.endsWith(`.${h}`))) {
      errors.push(`${at}: reference host ${host} isn't allowed`);
    }
  }
  for (const option of row.options) {
    if (option.includes("`")) errors.push(`${at}: backtick in an option`);
  }
  if (row.type === "true_false") {
    if (row.options[0] !== "True" || row.options[1] !== "False") {
      errors.push(`${at}: true/false options must be ["True", "False"]`);
    }
    if (!/^true or false:/i.test(row.prompt)) warnings.push(`${at}: start with "True or false:"`);
  }
  if (row.type === "single" && row.options.length !== 4)
    warnings.push(`${at}: single with ${row.options.length} options (4 preferred)`);
  if (row.type === "multiple" && !/select all that apply/i.test(row.prompt)) {
    warnings.push(`${at}: multiple-answer prompt should say "Select all that apply."`);
  }
  if (/all of the above|none of the above/i.test(row.options.join("\n"))) {
    errors.push(`${at}: "all/none of the above" option`);
  }
  if (row.type === "single") {
    const lengths = row.options.map((o) => o.length);
    const correct = lengths[row.correct[0]];
    const others = lengths.filter((_, j) => j !== row.correct[0]);

    if (correct > Math.max(...others) * 1.6 && correct > 60) {
      warnings.push(`${at}: the correct option is much longer than the others`);
    }
  }
}

// The mix.
const n = rows.length;
const share = (count: number) => Math.round((count / Math.max(n, 1)) * 100);
const count = (pred: (r: ImportRow) => boolean) => rows.filter(pred).length;

if (n + alreadyInCategory < 35) {
  errors.push(
    `only ${n + alreadyInCategory} questions in ${slug}, counting other files (35+ needed)`
  );
}

for (const d of ["easy", "medium", "hard"] as const) {
  if (count((r) => r.difficulty === d) === 0) errors.push(`no ${d} questions`);
}

const singles = rows.filter((r) => r.type === "single");

if (singles.length >= 20) {
  const positions = new Map<number, number>();

  for (const r of singles) positions.set(r.correct[0], (positions.get(r.correct[0]) ?? 0) + 1);
  for (const [index, c] of positions) {
    if (c / singles.length > 0.4)
      errors.push(`option ${index} is the answer to ${share(c)}% of singles (max 40%)`);
  }
}

const tf = rows.filter((r) => r.type === "true_false");

if (tf.length >= 4) {
  const trues = tf.filter((r) => r.correct[0] === 0).length;

  if (trues === 0 || trues === tf.length) warnings.push(`all true/false answers are the same`);
}

// Coverage against the syllabus in the track README: "- `tag` (n): …" under "(`slug`)".
const readme = await readFile(path.join(DATA_DIR, trackDir, "README.md"), "utf8").catch(() => "");
const section = readme.split(/\n#{2,3} /).find((s) => s.includes(`(\`${slug}\`)`)) ?? "";
const targets = [...section.matchAll(/^- `([a-z0-9.+#-]+)` \((\d+)\)/gm)].map(
  (m) => [m[1], Number(m[2])] as const
);
const primary = new Map<string, number>();

for (const r of rows) primary.set(r.tags[0], (primary.get(r.tags[0]) ?? 0) + 1);

console.info(
  `${relative}: ${n} questions` +
    (alreadyInCategory ? ` (+${alreadyInCategory} in other files of ${slug})` : "")
);
console.info(
  `  difficulty  easy ${share(count((r) => r.difficulty === "easy"))}% · medium ${share(count((r) => r.difficulty === "medium"))}% · hard ${share(count((r) => r.difficulty === "hard"))}%   (target 35/40/25)`
);
console.info(
  `  types       single ${share(singles.length)}% · multiple ${share(count((r) => r.type === "multiple"))}% · true/false ${share(tf.length)}%   (target 75/15/10)`
);
console.info(
  `  with code   ${share(count((r) => Boolean(r.code)))}%   (target 30%+ in language and framework categories)`
);

if (targets.length) {
  console.info(`  coverage (first tag vs. syllabus target)`);
  for (const [tag, want] of targets) {
    const got = primary.get(tag) ?? 0;
    const flag = Math.abs(got - want) > 2 ? "  ←" : "";

    console.info(`    ${tag.padEnd(20)} ${String(got).padStart(2)} / ${want}${flag}`);
    if (flag) warnings.push(`subtopic ${tag}: ${got} questions, syllabus says ${want} (±2)`);
  }
}

if (args.includes("--links")) {
  const { checked, broken, unreachableHosts } = await brokenUrls(
    rows.flatMap((r) => r.references.map((x) => x.url))
  );

  console.info(`  links       ${checked} checked, ${broken.length} broken`);
  if (unreachableHosts.length) {
    console.info(`              offline check (source or archive): ${unreachableHosts.join(", ")}`);
  }
  for (const b of broken) errors.push(`broken link (${b.result}): ${b.url}`);
}

for (const w of warnings) console.warn(`  warning: ${w}`);
for (const e of errors) console.error(`  ERROR: ${e}`);
console.info(
  errors.length ? `✗ ${errors.length} error(s)` : `✓ no errors (${warnings.length} warning(s))`
);
process.exit(errors.length ? 1 : 0);
