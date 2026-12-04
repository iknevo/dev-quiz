import "server-only";

import type { ObjectId } from "mongodb";

import {
  attemptsCollection,
  categoriesCollection,
  questionsCollection,
  usersCollection,
} from "@/features/core/server/collections";
import { countOpenReports } from "@/features/core/server/reports.service";
import type { QuestionStatus } from "@/features/core/types/content.constants";

/** Questions with fewer answers than this are too new to judge. */
export const MIN_ANSWERS_TO_JUDGE = 5;

export type QuestionToFix = {
  id: string;
  prompt: string;
  category: string;
  answered: number;
  correct: number;
  accuracy: number;
};

export async function getDashboard() {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const now = new Date();
  const [
    users,
    newUsers,
    admins,
    banned,
    finished,
    finishedThisWeek,
    guestFinished,
    byStatus,
    categories,
    publishedCategories,
    toFix,
    openReports,
  ] = await Promise.all([
    usersCollection().countDocuments(),
    usersCollection().countDocuments({ createdAt: { $gte: weekAgo } }),
    usersCollection().countDocuments({ role: "admin" }),
    usersCollection().countDocuments({
      banned: true,
      $or: [{ banExpires: null }, { banExpires: { $gt: now } }],
    }),
    attemptsCollection().countDocuments({ status: "finished" }),
    attemptsCollection().countDocuments({ status: "finished", finishedAt: { $gte: weekAgo } }),
    attemptsCollection().countDocuments({ status: "finished", userId: null }),
    questionsCollection()
      .aggregate<{ _id: QuestionStatus; n: number }>([
        { $group: { _id: "$status", n: { $sum: 1 } } },
      ])
      .toArray(),
    categoriesCollection().countDocuments(),
    categoriesCollection().countDocuments({ isPublished: true }),
    // The hardest published questions: often a wrong answer key, a misleading
    // prompt or a missing option. Ties go to the most answered.
    questionsCollection()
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
        { $limit: 10 },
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
      .toArray(),
    countOpenReports(),
  ]);
  const questions = { draft: 0, published: 0, archived: 0 };

  for (const row of byStatus) questions[row._id] += row.n;

  return {
    users: { total: users, newThisWeek: newUsers, admins, banned },
    quizzes: { finished, thisWeek: finishedThisWeek, byGuests: guestFinished },
    questions,
    categories: { total: categories, published: publishedCategories },
    openReports,
    questionsToFix: toFix.map((q): QuestionToFix => ({
      id: q._id.toHexString(),
      prompt: q.prompt,
      category: q.category[0]?.name ?? "—",
      answered: q.stats.answered,
      correct: q.stats.correct,
      accuracy: Math.round(q.accuracy * 100),
    })),
  };
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;
