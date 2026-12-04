import "server-only";

import {
  attemptsCollection,
  categoriesCollection,
  questionsCollection,
  tracksCollection,
  usersCollection,
} from "@/features/core/server/collections";
import { getQuestionsToFix } from "@/features/core/server/questions-to-fix.service";
import { countOpenReports } from "@/features/core/server/reports.service";
import { countPendingSubmissions } from "@/features/core/server/submissions.service";
import type { QuestionStatus } from "@/features/core/types/content.constants";

export async function getDashboard() {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const now = new Date();
  const [
    users,
    newUsers,
    admins,
    contributors,
    banned,
    finished,
    finishedThisWeek,
    guestFinished,
    byStatus,
    categories,
    publishedCategories,
    trackCount,
    questionsToFix,
    openReports,
    pendingReviews,
  ] = await Promise.all([
    usersCollection().countDocuments(),
    usersCollection().countDocuments({ createdAt: { $gte: weekAgo } }),
    usersCollection().countDocuments({ role: "admin" }),
    usersCollection().countDocuments({ role: "contributor" }),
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
    tracksCollection().countDocuments(),
    getQuestionsToFix(),
    countOpenReports(),
    countPendingSubmissions(),
  ]);
  const questions = { draft: 0, published: 0, archived: 0 };

  for (const row of byStatus) questions[row._id] += row.n;

  return {
    users: { total: users, newThisWeek: newUsers, admins, contributors, banned },
    quizzes: { finished, thisWeek: finishedThisWeek, byGuests: guestFinished },
    questions,
    categories: { total: categories, published: publishedCategories, tracks: trackCount },
    openReports,
    pendingReviews,
    questionsToFix,
  };
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;
