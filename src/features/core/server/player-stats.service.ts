import "server-only";

/** A player's stats and history: read by the learner area (their own) and admins (anyone's). */

import type { ObjectId } from "mongodb";

import {
  listPlayableCategories,
  playableCategoryDocs,
} from "@/features/core/server/categories.service";
import {
  attemptsCollection,
  categoriesCollection,
  tracksCollection,
  userQuestionStatsCollection,
} from "@/features/core/server/collections";
import { listPublishedTracks } from "@/features/core/server/tracks.service";
import type { AttemptMode } from "@/features/core/types/attempt-doc.types";
import type { CategoryColor, CategoryIconKey } from "@/features/core/types/content.constants";
import type { PlayableCategory } from "@/features/core/types/content.types";
import {
  WEAK_TOPIC_BELOW,
  WEAK_TOPIC_MIN_ANSWERS,
  type WeakTopic,
} from "@/features/core/types/user-stats.types";
import { attemptLabel } from "@/features/core/utils/attempt-label";

const ratio = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : null);

/**
 * Flagged questions a review can actually serve (still published, in a
 * published category), counted per category.
 */
async function reviewableByCategory(userId: string) {
  const rows = await userQuestionStatsCollection()
    .aggregate<{ _id: ObjectId; count: number }>([
      { $match: { userId, needsReview: true } },
      {
        $lookup: {
          from: "questions",
          localField: "questionId",
          foreignField: "_id",
          as: "question",
          pipeline: [{ $match: { status: "published" } }, { $project: { categoryId: 1 } }],
        },
      },
      { $unwind: "$question" },
      { $group: { _id: "$question.categoryId", count: { $sum: 1 } } },
    ])
    .toArray();

  return new Map(rows.map((r) => [r._id.toHexString(), r.count]));
}

export type ReviewSummary = {
  total: number;
  categories: (PlayableCategory & { toReview: number })[];
};

/** The review page: how many flagged questions each playable category has. */
export async function getReviewSummary(userId: string): Promise<ReviewSummary> {
  const [reviewable, playable] = await Promise.all([
    reviewableByCategory(userId),
    listPlayableCategories(),
  ]);
  const categories = playable
    .map((c) => ({ ...c, toReview: reviewable.get(c.id) ?? 0 }))
    .filter((c) => c.toReview > 0);

  return { total: categories.reduce((sum, c) => sum + c.toReview, 0), categories };
}

export type CategoryProgress = PlayableCategory & {
  answered: number;
  correct: number;
  /** Percent, or null before the first answer. */
  accuracy: number | null;
  /** Distinct questions answered at least once. */
  seen: number;
  toReview: number;
};

export type Overview = {
  quizzes: number;
  answered: number;
  accuracy: number | null;
  toReview: number;
  categories: CategoryProgress[];
};

/** The profile's numbers: totals plus accuracy and coverage per playable category. */
export async function getOverview(userId: string): Promise<Overview> {
  const [quizzes, perCategory, reviewable, playable] = await Promise.all([
    attemptsCollection().countDocuments({ userId, status: "finished" }),
    userQuestionStatsCollection()
      .aggregate<{ _id: ObjectId; correct: number; wrong: number; seen: number }>([
        { $match: { userId } },
        {
          $group: {
            _id: "$categoryId",
            correct: { $sum: "$correctCount" },
            wrong: { $sum: "$wrongCount" },
            seen: { $sum: 1 },
          },
        },
      ])
      .toArray(),
    reviewableByCategory(userId),
    listPlayableCategories(),
  ]);
  const stats = new Map(perCategory.map((r) => [r._id.toHexString(), r]));
  const correct = perCategory.reduce((sum, r) => sum + r.correct, 0);
  const answered = perCategory.reduce((sum, r) => sum + r.correct + r.wrong, 0);
  const categories = playable.map((c): CategoryProgress => {
    const row = stats.get(c.id);
    const total = row ? row.correct + row.wrong : 0;

    return {
      ...c,
      answered: total,
      correct: row?.correct ?? 0,
      accuracy: ratio(row?.correct ?? 0, total),
      seen: Math.min(row?.seen ?? 0, c.questionCount),
      toReview: reviewable.get(c.id) ?? 0,
    };
  });

  return {
    quizzes,
    answered,
    accuracy: ratio(correct, answered),
    toReview: categories.reduce((sum, c) => sum + c.toReview, 0),
    categories,
  };
}

/**
 * The player's least accurate topics, worst first (at most 5): every answer to
 * a question that is still playable, summed per track and tag (a tag can mean
 * different things in different tracks, and each track has its own mixed
 * quiz). Only topics with at least WEAK_TOPIC_MIN_ANSWERS answers and accuracy
 * under WEAK_TOPIC_BELOW%.
 */
export async function getWeakTopics(userId: string): Promise<WeakTopic[]> {
  const [playable, tracks] = await Promise.all([playableCategoryDocs(), listPublishedTracks()]);
  const trackOf = new Map(playable.map((c) => [c._id.toHexString(), c.trackId.toHexString()]));
  const trackById = new Map(tracks.map((t) => [t.id, { slug: t.slug, name: t.name }]));
  const rows = await userQuestionStatsCollection()
    .aggregate<{ _id: { tag: string; categoryId: ObjectId }; correct: number; answered: number }>([
      { $match: { userId } },
      {
        $lookup: {
          from: "questions",
          localField: "questionId",
          foreignField: "_id",
          as: "question",
          pipeline: [
            { $match: { status: "published", categoryId: { $in: playable.map((c) => c._id) } } },
            { $project: { tags: 1, categoryId: 1 } },
          ],
        },
      },
      { $unwind: "$question" },
      { $unwind: "$question.tags" },
      {
        $group: {
          _id: { tag: "$question.tags", categoryId: "$question.categoryId" },
          correct: { $sum: "$correctCount" },
          answered: { $sum: { $add: ["$correctCount", "$wrongCount"] } },
        },
      },
    ])
    .toArray();

  // Fold categories into their track.
  const topics = new Map<
    string,
    { tag: string; trackId: string; correct: number; answered: number }
  >();

  for (const row of rows) {
    const trackId = trackOf.get(row._id.categoryId.toHexString());

    if (!trackId) continue;

    const key = `${trackId}\u0000${row._id.tag}`;
    const topic = topics.get(key) ?? { tag: row._id.tag, trackId, correct: 0, answered: 0 };

    topic.correct += row.correct;
    topic.answered += row.answered;
    topics.set(key, topic);
  }

  return [...topics.values()]
    .filter((t) => t.answered >= WEAK_TOPIC_MIN_ANSWERS && trackById.has(t.trackId))
    .map((t) => ({
      tag: t.tag,
      answered: t.answered,
      accuracy: ratio(t.correct, t.answered) ?? 0,
      track: trackById.get(t.trackId)!,
    }))
    .filter((t) => t.accuracy < WEAK_TOPIC_BELOW)
    .sort(
      (a, b) => a.accuracy - b.accuracy || b.answered - a.answered || a.tag.localeCompare(b.tag)
    )
    .slice(0, 5);
}

export type HistoryEntry = {
  id: string;
  mode: AttemptMode;
  label: string;
  icon: CategoryIconKey;
  color: CategoryColor;
  score: number;
  maxScore: number;
  correct: number;
  total: number;
  timed: boolean;
  finishedAt: Date;
};

export const HISTORY_PAGE_SIZE = 10;

/** Finished attempts, newest first. */
export async function getHistory(userId: string, page: number) {
  const where = { userId, status: "finished" as const };
  const [docs, total] = await Promise.all([
    attemptsCollection()
      .find(where)
      .sort({ startedAt: -1 })
      .skip((page - 1) * HISTORY_PAGE_SIZE)
      .limit(HISTORY_PAGE_SIZE)
      .toArray(),
    attemptsCollection().countDocuments(where),
  ]);
  const categoryIds = docs.flatMap((d) => (d.categoryId ? [d.categoryId] : []));
  const trackIds = docs.flatMap((d) => (d.trackId ? [d.trackId] : []));
  const [categories, tracks] = await Promise.all([
    categoriesCollection()
      .find({ _id: { $in: categoryIds } })
      .toArray(),
    tracksCollection()
      .find({ _id: { $in: trackIds } })
      .toArray(),
  ]);
  const byId = new Map(categories.map((c) => [c._id.toHexString(), c]));
  const trackById = new Map(tracks.map((t) => [t._id.toHexString(), t]));

  const items: HistoryEntry[] = docs.map((d) => {
    const category = d.categoryId ? byId.get(d.categoryId.toHexString()) : undefined;
    const track = d.trackId ? trackById.get(d.trackId.toHexString()) : undefined;
    const { name, icon, color } = attemptLabel(d, category ?? null, track ?? null);

    return {
      id: d._id.toHexString(),
      mode: d.mode,
      label: name,
      icon,
      color,
      score: d.score,
      maxScore: d.maxScore,
      correct: d.items.filter((i) => i.correct).length,
      total: d.items.length,
      timed: d.timed,
      finishedAt: d.finishedAt ?? d.startedAt,
    };
  });

  return {
    items,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / HISTORY_PAGE_SIZE)),
  };
}
