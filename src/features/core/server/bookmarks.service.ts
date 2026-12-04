import "server-only";

import type { CategoryColor, CategoryIconKey } from "../types/content.constants";
import { MAX_BOOKMARKS } from "../types/user-stats.types";
import { TRPCError } from "@trpc/server";
import { MongoServerError, ObjectId } from "mongodb";

import { bookmarksCollection, categoriesCollection, oid, questionsCollection } from "./collections";

/** Saves or un-saves a published question. Returns the new state. */
export async function toggleBookmark(userId: string, questionId: string) {
  const _id = oid(questionId);
  const removed = await bookmarksCollection().deleteOne({ userId, questionId: _id });

  if (removed.deletedCount > 0) return { bookmarked: false };

  const question = await questionsCollection().findOne(
    { _id, status: "published" },
    { projection: { categoryId: 1 } }
  );

  if (!question) throw new TRPCError({ code: "NOT_FOUND", message: "Question not found" });

  if ((await bookmarksCollection().countDocuments({ userId })) >= MAX_BOOKMARKS) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: `You can save up to ${MAX_BOOKMARKS} questions. Remove some first.`,
    });
  }

  try {
    await bookmarksCollection().insertOne({
      _id: new ObjectId(),
      userId,
      questionId: _id,
      categoryId: question.categoryId,
      createdAt: new Date(),
    });
  } catch (error) {
    // A double click raced us: it's saved either way.
    if (!(error instanceof MongoServerError && error.code === 11000)) throw error;
  }

  return { bookmarked: true };
}

/** Every question id the user has saved. */
export async function bookmarkedIds(userId: string) {
  const docs = await bookmarksCollection()
    .find({ userId }, { projection: { questionId: 1 } })
    .toArray();

  return docs.map((d) => d.questionId.toHexString());
}

export type SavedQuestion = {
  id: string;
  prompt: string;
  category: { name: string; icon: CategoryIconKey; color: CategoryColor };
  savedAt: Date;
};

/**
 * Saved questions that can still be played (published, in a published
 * category), newest first. Prompts only: never the answer.
 */
export async function listBookmarks(userId: string): Promise<SavedQuestion[]> {
  const [bookmarks, categories] = await Promise.all([
    bookmarksCollection().find({ userId }).sort({ createdAt: -1 }).toArray(),
    categoriesCollection().find({ isPublished: true }).toArray(),
  ]);
  const categoryById = new Map(categories.map((c) => [c._id.toHexString(), c]));
  const questions = await questionsCollection()
    .find(
      { _id: { $in: bookmarks.map((b) => b.questionId) }, status: "published" },
      { projection: { prompt: 1, categoryId: 1 } }
    )
    .toArray();
  const questionById = new Map(questions.map((q) => [q._id.toHexString(), q]));

  return bookmarks.flatMap((b) => {
    const question = questionById.get(b.questionId.toHexString());
    const category = question && categoryById.get(question.categoryId.toHexString());

    if (!question || !category) return [];

    return [
      {
        id: question._id.toHexString(),
        prompt: question.prompt,
        category: { name: category.name, icon: category.icon, color: category.color },
        savedAt: b.createdAt,
      },
    ];
  });
}
