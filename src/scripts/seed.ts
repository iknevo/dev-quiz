/**
 * Seed the starter categories and the 15 legacy React questions (published).
 * Idempotent: categories match by slug and questions by content hash, and
 * existing documents are never overwritten, so admin edits survive a re-run.
 *
 *   bun run db:seed
 *   NODE_ENV=production bun run db:seed --yes
 */
import { MongoClient, type ObjectId } from "mongodb";

import legacy from "./data/react-legacy.json";
import type { CategoryValues } from "@/features/core/types/category.schema";
import {
  importFileSchema,
  importRowSchema,
  rowToQuestionFields,
} from "@/features/core/types/import.schema";
import { contentHash } from "@/features/core/utils/content-hash";
import { ensureContentIndexes } from "@/features/core/utils/content-indexes";
import { ensureQuizIndexes } from "@/features/quiz/utils/quiz-indexes";

const CATEGORIES: CategoryValues[] = [
  {
    name: "React",
    slug: "react",
    description: "Components, props, state, hooks and effects.",
    icon: "code",
    color: "sw-10",
    isPublished: true,
  },
  {
    name: "Next.js",
    slug: "nextjs",
    description: "Routing, Server Components, caching and data fetching.",
    icon: "zap",
    color: "sw-11",
    isPublished: false,
  },
  {
    name: "Frontend",
    slug: "frontend",
    description: "HTML, CSS, the DOM, accessibility and browser APIs.",
    icon: "layout",
    color: "sw-4",
    isPublished: false,
  },
  {
    name: "Backend",
    slug: "backend",
    description: "HTTP, APIs, databases, auth and caching.",
    icon: "database",
    color: "sw-6",
    isPublished: false,
  },
];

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

  const categories = db.collection("categories");
  const now = new Date();

  for (const [order, category] of CATEGORIES.entries()) {
    await categories.updateOne(
      { slug: category.slug },
      { $setOnInsert: { ...category, order, createdAt: now, updatedAt: now } },
      { upsert: true }
    );
  }

  const file = importFileSchema.parse(legacy);
  const react = await categories.findOne<{ _id: ObjectId }>({ slug: file.category });

  if (!react) throw new Error(`Category "${file.category}" is missing after seeding categories.`);

  const questions = db.collection("questions");
  let inserted = 0;

  for (const raw of file.questions) {
    const fields = rowToQuestionFields(importRowSchema.parse(raw));
    const hash = contentHash(fields.prompt, fields.code?.source);
    const { upsertedCount } = await questions.updateOne(
      { contentHash: hash },
      {
        $setOnInsert: {
          ...fields,
          categoryId: react._id,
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

    inserted += upsertedCount;
  }

  console.info(
    `Seeded ${dbName}: ${CATEGORIES.length} categories checked, ${inserted} new question(s), ` +
      `${file.questions.length - inserted} already there.`
  );
} finally {
  await client.close();
}
