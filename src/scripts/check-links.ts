/**
 * Check that every reference link in the seed data still resolves: the guard
 * against moved docs and made-up URLs. Needs the network, so it isn't part of
 * `bun run test`; run it before signing off new question files.
 *
 *   bun run seed:links                # every pack
 *   bun run seed:links flutter data   # only these tracks
 */
import { PACKS } from "./data/seed-data";
import { brokenUrls } from "./lib/check-urls";
import { importFileSchema, importRowSchema } from "@/features/core/types/import.schema";

const only = process.argv.slice(2);
const unknown = only.filter((slug) => !PACKS.some((p) => p.track.slug === slug));

if (unknown.length) {
  console.error(`Unknown track(s): ${unknown.join(", ")}`);
  process.exit(1);
}

/** url (without its #fragment) → where it's used */
const uses = new Map<string, string[]>();

for (const pack of PACKS) {
  if (only.length && !only.includes(pack.track.slug)) continue;

  for (const { name, data } of pack.files) {
    for (const raw of importFileSchema.parse(data).questions) {
      const row = importRowSchema.parse(raw);

      for (const ref of row.references) {
        const url = ref.url.split("#")[0];

        uses.set(url, [...(uses.get(url) ?? []), `${name}: ${row.prompt.slice(0, 60)}`]);
      }
    }
  }
}

const { checked, broken, unreachableHosts } = await brokenUrls(uses.keys());

for (const { url, result } of broken) {
  console.error(`✗ ${result} ${url}`);
  for (const use of uses.get(url)!) console.error(`    ${use}`);
}

console.info(`Checked ${checked} unique link(s): ${broken.length} broken.`);
if (unreachableHosts.length) {
  console.info(
    `Unreachable from this network, so checked via their docs source or a recent archived copy: ${unreachableHosts.join(", ")}`
  );
}
process.exit(broken.length ? 1 : 0);
