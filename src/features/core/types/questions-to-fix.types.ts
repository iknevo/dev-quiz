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
