import type { Db } from "mongodb";

/**
 * Indexes for the content collections. Not server-only on purpose: the
 * `db:indexes` script and the integration tests call it with their own `Db`.
 */
export async function ensureContentIndexes(db: Db) {
  await db.collection("categories").createIndexes([
    { key: { slug: 1 }, name: "slug_unique", unique: true },
    { key: { order: 1 }, name: "order" },
  ]);

  await db.collection("questions").createIndexes([
    { key: { categoryId: 1, status: 1, difficulty: 1 }, name: "category_status_difficulty" },
    { key: { tags: 1 }, name: "tags" },
    { key: { contentHash: 1 }, name: "content_hash" },
    { key: { updatedAt: -1, _id: -1 }, name: "recent" },
  ]);
}
