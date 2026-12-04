import type { Db } from "mongodb";

/**
 * Indexes for the content collections (tracks, categories, questions), per-user question stats, bookmarks, question reports and
 * contributors' submissions. Not server-only on purpose: the
 * `db:indexes` script and the integration tests call it with their own `Db`.
 */
export async function ensureContentIndexes(db: Db) {
  await db.collection("tracks").createIndexes([
    { key: { slug: 1 }, name: "slug_unique", unique: true },
    { key: { order: 1 }, name: "order" },
  ]);

  await db.collection("categories").createIndexes([
    { key: { trackId: 1, order: 1 }, name: "track_order" },
    { key: { slug: 1 }, name: "slug_unique", unique: true },
    { key: { order: 1 }, name: "order" },
  ]);

  await db.collection("questions").createIndexes([
    { key: { categoryId: 1, status: 1, difficulty: 1 }, name: "category_status_difficulty" },
    { key: { tags: 1 }, name: "tags" },
    { key: { contentHash: 1 }, name: "content_hash" },
    { key: { updatedAt: -1, _id: -1 }, name: "recent" },
    { key: { authorId: 1 }, name: "author" },
  ]);

  await db.collection("userQuestionStats").createIndexes([
    { key: { userId: 1, questionId: 1 }, name: "user_question_unique", unique: true },
    { key: { userId: 1, needsReview: 1, categoryId: 1 }, name: "user_review" },
  ]);

  await db.collection("bookmarks").createIndexes([
    { key: { userId: 1, questionId: 1 }, name: "user_question_unique", unique: true },
    { key: { userId: 1, createdAt: -1 }, name: "user_recent" },
  ]);

  await db.collection("questionReports").createIndexes([
    // One open report per user and question, which also keeps spam down.
    {
      key: { userId: 1, questionId: 1 },
      name: "user_question_open_unique",
      unique: true,
      partialFilterExpression: { status: "open" },
    },
    { key: { status: 1, createdAt: -1 }, name: "status_recent" },
    { key: { questionId: 1, status: 1 }, name: "question_status" },
  ]);

  await db.collection("submissions").createIndexes([
    { key: { authorId: 1, updatedAt: -1 }, name: "author_recent" },
    { key: { status: 1, submittedAt: 1 }, name: "status_submitted" },
    // Open edits on a question: the admin edit page's notice and "one open edit per contributor".
    { key: { "items.targetId": 1, "items.status": 1 }, name: "item_target" },
  ]);
}
