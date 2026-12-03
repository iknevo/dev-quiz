import { createLoader, parseAsInteger, parseAsString, parseAsStringLiteral } from "nuqs/server";

import { DIFFICULTIES, QUESTION_STATUSES } from "@/features/core/types/content.constants";

/** URL state of the question list. Shared by the route (prefetch) and the table. */
export const questionSearchParams = {
  category: parseAsString,
  status: parseAsStringLiteral(QUESTION_STATUSES),
  difficulty: parseAsStringLiteral(DIFFICULTIES),
  tag: parseAsString,
  q: parseAsString.withDefault(""),
  page: parseAsInteger.withDefault(1),
};

export const loadQuestionSearchParams = createLoader(questionSearchParams);

export const QUESTIONS_PAGE_SIZE = 20;

type Params = {
  category: string | null;
  status: (typeof QUESTION_STATUSES)[number] | null;
  difficulty: (typeof DIFFICULTIES)[number] | null;
  tag: string | null;
  q: string;
  page: number;
};

/** The filter part, as `admin.questions.export` takes it. */
export function toQuestionFilter(params: Omit<Params, "page">) {
  return {
    categoryId: params.category && /^[a-f\d]{24}$/i.test(params.category) ? params.category : null,
    status: params.status,
    difficulty: params.difficulty,
    tag: params.tag,
    q: params.q.trim() || null,
  };
}

/** The exact `admin.questions.list` input, so the server prefetch and the client share a cache key. */
export function toQuestionListInput(params: Params) {
  return {
    ...toQuestionFilter(params),
    page: Math.max(1, params.page),
    pageSize: QUESTIONS_PAGE_SIZE,
  };
}
