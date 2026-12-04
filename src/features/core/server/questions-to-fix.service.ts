import "server-only";

import { MIN_ANSWERS_TO_JUDGE, type QuestionToFix } from "../types/questions-to-fix.types";
import type { ObjectId } from "mongodb";

import { questionsCollection } from "./collections";

/**
 * The hardest published questions: often a wrong answer key, a misleading
 * prompt or a missing option. Ties go to the most answered.
 */
export async function getQuestionsToFix(limit = 10): Promise<QuestionToFix[]> {
  const rows = await questionsCollection()
    .aggregate<{
      _id: ObjectId;
      prompt: string;
      stats: { answered: number; correct: number };
      category: { name: string }[];
      accuracy: number;
    }>([
      { $match: { status: "published", "stats.answered": { $gte: MIN_ANSWERS_TO_JUDGE } } },
      { $addFields: { accuracy: { $divide: ["$stats.correct", "$stats.answered"] } } },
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
