import type { ObjectId } from "mongodb";

import type {
  CategoryColor,
  CategoryIconKey,
  CodeLang,
  Difficulty,
  QuestionStatus,
  QuestionType,
} from "./content.constants";

/**
 * A group of related categories ("Web development", "Data"). The play screen
 * groups categories by track, and a mixed quiz draws from one track only.
 */
export type TrackDoc = {
  _id: ObjectId;
  slug: string;
  name: string;
  description: string;
  icon: CategoryIconKey;
  color: CategoryColor;
  order: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type CategoryDoc = {
  _id: ObjectId;
  /** Its track. Playable only while both are published. */
  trackId: ObjectId;
  slug: string;
  name: string;
  description: string;
  icon: CategoryIconKey;
  color: CategoryColor;
  order: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type QuestionOption = { id: string; text: string };
export type QuestionCode = { lang: CodeLang; source: string };
export type QuestionReference = { title: string; url: string };

export type QuestionDoc = {
  _id: ObjectId;
  categoryId: ObjectId;
  type: QuestionType;
  /** Markdown. */
  prompt: string;
  code: QuestionCode | null;
  options: QuestionOption[];
  correctOptionIds: string[];
  /** Markdown, shown after the player answers. */
  explanation: string;
  difficulty: Difficulty;
  tags: string[];
  /** "Learn more" links. Questions created before they existed have none. */
  references?: QuestionReference[];
  status: QuestionStatus;
  /** `contentHash(prompt, code.source)`, for duplicate detection. */
  contentHash: string;
  stats: { answered: number; correct: number };
  authorId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

/** A track as sent to the client (ids as strings). */
export type Track = Omit<TrackDoc, "_id"> & { id: string };

export type TrackWithCounts = Track & { categoryCount: number };

/** A category as sent to the client (ids as strings). */
export type Category = Omit<CategoryDoc, "_id" | "trackId"> & { id: string; trackId: string };

export type CategoryWithCounts = Category & {
  counts: Record<QuestionStatus | "total", number>;
};

/** A tag and how many published questions carry it. */
export type TagCount = { tag: string; count: number };

/** Published-question counts for a quiz setup screen. */
export type PlayableCounts = {
  questionCount: number;
  byDifficulty: Record<Difficulty, number>;
  /** Most used first. */
  tags: TagCount[];
};

/** A published category on the play screen, with its published-question counts. */
export type PlayableCategory = Category & PlayableCounts;

/** A published track on the play screen, with its playable categories in order. */
export type PlayableTrack = Track & { categories: PlayableCategory[] };

/** A question as sent to admin screens (ids as strings, includes the answer). */
export type Question = Omit<QuestionDoc, "_id" | "categoryId"> & { id: string; categoryId: string };
