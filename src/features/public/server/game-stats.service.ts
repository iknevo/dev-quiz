import "server-only";

import { listPlayableCategories } from "@/features/core/server/categories.service";
import { attemptsCollection } from "@/features/core/server/collections";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export type GameStats = {
  /** Published questions in published categories. */
  questions: number;
  /** Published categories that have at least one question to play. */
  categories: number;
  /** Quizzes finished in the last 7 days, by guests and players alike. */
  quizzesThisWeek: number;
  /** Quizzes finished ever (guest quizzes expire after 24 hours). */
  quizzesPlayed: number;
};

/** The home page's numbers: what there is to play, and how much people play. */
export async function getGameStats(): Promise<GameStats> {
  const [categories, quizzesThisWeek, quizzesPlayed] = await Promise.all([
    listPlayableCategories(),
    attemptsCollection().countDocuments({
      status: "finished",
      finishedAt: { $gte: new Date(Date.now() - WEEK_MS) },
    }),
    attemptsCollection().countDocuments({ status: "finished" }),
  ]);
  const playable = categories.filter((c) => c.questionCount > 0);

  return {
    questions: playable.reduce((sum, c) => sum + c.questionCount, 0),
    categories: playable.length,
    quizzesThisWeek,
    quizzesPlayed,
  };
}
