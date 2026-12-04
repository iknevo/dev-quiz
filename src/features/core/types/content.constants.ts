/** Shared enums for categories and questions. Pure data: safe for client, server and scripts. */

export const QUESTION_TYPES = ["single", "multiple", "true_false"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const QUESTION_STATUSES = ["draft", "published", "archived"] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

/** Points awarded for a correct answer. */
export const POINTS: Record<Difficulty, number> = { easy: 10, medium: 20, hard: 30 };

export { CODE_LANGS, type CodeLang } from "@/lib/code-langs";

/** Icon keys a category can use; mapped to pixelarticons in `CategoryIcon`. */
export const CATEGORY_ICONS = [
  "code",
  "layout",
  "database",
  "zap",
  "bug",
  "shield",
  "book",
  "grid",
  "keyboard",
  "lightbulb",
  "target",
  "gamepad",
  "phone",
  "chart",
  "git",
  "cpu",
  "cloud",
  "box",
] as const;
export type CategoryIconKey = (typeof CATEGORY_ICONS)[number];

/** Sweetie 16 accent colors a category can use (`--sw-N` tokens). */
export const CATEGORY_COLORS = [
  "sw-2",
  "sw-3",
  "sw-4",
  "sw-5",
  "sw-6",
  "sw-7",
  "sw-9",
  "sw-10",
  "sw-11",
  "sw-1",
] as const;
export type CategoryColor = (typeof CATEGORY_COLORS)[number];

export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 6;
export const MAX_TAGS = 8;
export const MAX_REFERENCES = 5;
export const MAX_IMPORT_ROWS = 500;
