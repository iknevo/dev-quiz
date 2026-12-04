/** Questions with fewer answers than this are too new to judge. */
export const MIN_ANSWERS_TO_JUDGE = 5;

/**
 * Accuracy (%) under which a question looks broken: most players get it wrong,
 * which often means a wrong answer key or a misleading prompt. A question most
 * players get right isn't one to fix, however few of them there are.
 */
export const FIX_ACCURACY_BELOW = 50;

export type QuestionToFix = {
  id: string;
  prompt: string;
  category: string;
  answered: number;
  correct: number;
  accuracy: number;
};
