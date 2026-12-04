import "server-only";

import {
  FIX_ACCURACY_BELOW,
  MIN_ANSWERS_TO_JUDGE,
  type QuestionToFix,
} from "../types/questions-to-fix.types";
import type { ObjectId } from "mongodb";

import { questionsCollection } from "./collections";

/**
 * Published questions most players get wrong (accuracy under
 * FIX_ACCURACY_BELOW%, with enough answers to judge): often a wrong answer
 * key, a misleading prompt or a missing option. Lowest accuracy first; ties go
 * to the most answered.
 */
export async function getQuestionsToFix(
  limit = 10,
  /** Only these categories: contributors see what players see. */
  categoryIds?: ObjectId[]
): Promise<QuestionToFix[]> {
  const rows = await questionsCollection()
    .aggregate<{
      _id: ObjectId;
      prompt: string;
      stats: { answered: number; correct: number };
      category: { name: string }[];
      accuracy: number;
    }>([
      {
        $match: {
          status: "published",
          "stats.answered": { $gte: MIN_ANSWERS_TO_JUDGE },
          ...(categoryIds ? { categoryId: { $in: categoryIds } } : {}),
        },
      },
      { $addFields: { accuracy: { $divide: ["$stats.correct", "$stats.answered"] } } },
      { $match: { accuracy: { $lt: FIX_ACCURACY_BELOW / 100 } } },
      { $sort: { accuracy: 1, "stats.answered": -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
          pipeline: [{ $project: { name: 1 } }],
        },
      },
      { $project: { prompt: 1, stats: 1, category: 1, accuracy: 1 } },
    ])
    .toArray();

  return rows.map((q) => ({
    id: q._id.toHexString(),
    prompt: q.prompt,
    category: q.category[0]?.name ?? "—",
    answered: q.stats.answered,
    correct: q.stats.correct,
    accuracy: Math.round(q.accuracy * 100),
  }));
}
