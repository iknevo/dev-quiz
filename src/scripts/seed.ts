/**
 * Seed the tracks, categories and their questions (published), from the packs
 * in src/scripts/data (one per track; see seed-data.ts and each pack's README).
 * Idempotent: categories match by slug and questions by content hash, and
 * existing documents are never overwritten, so admin edits survive a re-run.
 *
 *   bun run db:seed
 *   NODE_ENV=production bun run db:seed --yes
 */
import { MongoClient, type ObjectId } from "mongodb";

import { CATEGORIES, SEED_FILES, TRACKS } from "./data/seed-data";
import {
  importFileSchema,
  importRowSchema,
  rowToQuestionFields,
} from "@/features/core/types/import.schema";
import { contentHash } from "@/features/core/utils/content-hash";
import { ensureContentIndexes } from "@/features/core/utils/content-indexes";
import { migrateCatalog } from "@/features/core/utils/migrate-catalog";
import { migrateTracks } from "@/features/core/utils/migrate-tracks";
import { ensureQuizIndexes } from "@/features/quiz/utils/quiz-indexes";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB ?? "dev-quiz";

if (!uri) {
  console.error("MONGODB_URI is not set (the script reads .env.local).");
  process.exit(1);
}
if (process.env.NODE_ENV === "production" && !process.argv.includes("--yes")) {
  console.error(
    "NODE_ENV is production. Re-run with --yes if you really mean to seed this database."
  );
  process.exit(1);
}

const client = new MongoClient(uri);

try {
  const db = client.db(dbName);

  await ensureContentIndexes(db);
  await ensureQuizIndexes(db);

  const tracks = db.collection("tracks");
  const categories = db.collection("categories");
  const now = new Date();

  for (const [order, track] of TRACKS.entries()) {
    await tracks.updateOne(
      { slug: track.slug },
      { $setOnInsert: { ...track, order, createdAt: now, updatedAt: now } },
      { upsert: true }
    );
  }

  // Databases from before tracks: their categories join the default track.
  await migrateTracks(db);

  for (const [order, { track: trackSlug, ...category }] of CATEGORIES.entries()) {
    const track = await tracks.findOne<{ _id: ObjectId }>({ slug: trackSlug });

    if (!track) throw new Error(`Category "${category.slug}": track "${trackSlug}" doesn't exist.`);

    await categories.updateOne(
      { slug: category.slug },
      {
        $setOnInsert: { ...category, trackId: track._id, order, createdAt: now, updatedAt: now },
      },
      { upsert: true }
    );
  }

  // Databases seeded with the one-track catalog: React and Next.js move to
  // Frontend frameworks, and the empty Frontend/Backend placeholders go.
  const catalog = await migrateCatalog(db);

  if (catalog.categoriesMoved || catalog.placeholdersDeleted.length) {
    console.info(
      `  catalog: ${catalog.categoriesMoved} moved to a new track, ` +
        `deleted placeholders: ${catalog.placeholdersDeleted.join(", ") || "none"}`
    );
  }

  const questions = db.collection("questions");
  let inserted = 0;
  let total = 0;

  for (const { name, data } of SEED_FILES) {
    const file = importFileSchema.parse(data);
    const category = await categories.findOne<{ _id: ObjectId }>({ slug: file.category });

    if (!category) throw new Error(`${name}: category "${file.category}" doesn't exist.`);

    let added = 0;

    for (const raw of file.questions) {
      const fields = rowToQuestionFields(importRowSchema.parse(raw));
      const hash = contentHash(fields.prompt, fields.code?.source);
      const { upsertedCount } = await questions.updateOne(
        { contentHash: hash },
        {
          $setOnInsert: {
            ...fields,
            categoryId: category._id,
            contentHash: hash,
            status: "published",
            stats: { answered: 0, correct: 0 },
            authorId: null,
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true }
      );

      added += upsertedCount;
    }

    inserted += added;
    total += file.questions.length;
    console.info(`  ${name}: ${added} new, ${file.questions.length - added} already there`);
  }

  console.info(
    `Seeded ${dbName}: ${TRACKS.length} track(s) and ${CATEGORIES.length} categories checked, ${inserted} new question(s), ` +
      `${total - inserted} already there.`
  );
} finally {
  await client.close();
}
