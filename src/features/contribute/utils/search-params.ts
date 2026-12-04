import { createLoader, parseAsInteger, parseAsString, parseAsStringLiteral } from "nuqs/server";

import { DIFFICULTIES, type Difficulty } from "@/features/core/types/content.constants";
import { SUBMISSION_STATUSES, type SubmissionStatus } from "@/features/core/types/submission.types";

/** URL state of "My submissions". Shared by the page (prefetch) and the table. */
export const submissionSearchParams = {
  status: parseAsStringLiteral(SUBMISSION_STATUSES),
  page: parseAsInteger.withDefault(1),
};

export const loadSubmissionSearchParams = createLoader(submissionSearchParams);

/** The exact `contribute.submissions.list` input, so server and client share a cache key. */
export function toSubmissionListInput(params: { status: SubmissionStatus | null; page: number }) {
  return { status: params.status, page: Math.max(1, params.page) };
}

/** URL state of the question bank browser. */
export const questionBrowseParams = {
  q: parseAsString.withDefault(""),
  category: parseAsString,
  difficulty: parseAsStringLiteral(DIFFICULTIES),
  page: parseAsInteger.withDefault(1),
};

export const loadQuestionBrowseParams = createLoader(questionBrowseParams);

export function toQuestionBrowseInput(params: {
  q: string;
  category: string | null;
  difficulty: Difficulty | null;
  page: number;
}) {
  return {
    q: params.q.trim() || null,
    categoryId: params.category && /^[a-f\d]{24}$/i.test(params.category) ? params.category : null,
    difficulty: params.difficulty,
    page: Math.max(1, params.page),
  };
}

export const reportPageParams = { page: parseAsInteger.withDefault(1) };
export const loadReportPageParams = createLoader(reportPageParams);
