import type { QuestionType } from "@/features/core/types/content.constants";

/**
 * All-or-nothing: the picked set must equal the correct set. Single and
 * true/false questions also need exactly one pick.
 */
export function grade(type: QuestionType, correctIds: string[], selected: string[]) {
  const picked = new Set(selected);

  if (type !== "multiple" && picked.size !== 1) return false;
  if (picked.size !== new Set(correctIds).size) return false;

  return correctIds.every((id) => picked.has(id));
}

/** Correct options the player didn't pick. */
export function missedOptionIds(correctIds: string[], selected: string[]) {
  return correctIds.filter((id) => !selected.includes(id));
}

/** Option states for review screens, shared by the runner and the results page. */
export type OptionOutcome = "correct" | "wrong" | "missed" | "neutral";

export function optionOutcome(id: string, correctIds: string[], selected: string[]): OptionOutcome {
  const isCorrect = correctIds.includes(id);
  const picked = selected.includes(id);

  if (isCorrect && picked) return "correct";
  if (isCorrect) return "missed";
  if (picked) return "wrong";

  return "neutral";
}
