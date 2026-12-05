import { createLoader, parseAsInteger, parseAsStringLiteral } from "nuqs/server";

export const REVIEW_FILTERS = ["pending", "changes_requested", "approved", "declined"] as const;
export type ReviewFilter = (typeof REVIEW_FILTERS)[number];

/** URL state of the review queue. Shared by the page (prefetch) and the table. */
export const reviewSearchParams = {
  status: parseAsStringLiteral(REVIEW_FILTERS).withDefault("pending"),
  page: parseAsInteger.withDefault(1),
};

export const loadReviewSearchParams = createLoader(reviewSearchParams);

/** The exact `admin.review.list` input, so the server prefetch and the client share a cache key. */
export function toReviewListInput(params: { status: ReviewFilter; page: number }) {
  return { status: params.status, page: Math.max(1, params.page) };
}
