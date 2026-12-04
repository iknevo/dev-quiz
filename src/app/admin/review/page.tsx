import type { Metadata } from "next";

import { ReviewQueue } from "@/features/admin/components/review-queue";
import {
  loadReviewSearchParams,
  toReviewListInput,
} from "@/features/admin/utils/review-search-params";
import { protect } from "@/features/auth/utils/session";
import { HydrateClient, getQueryClient, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Review · Admin", robots: { index: false } };

export default async function ReviewPage({ searchParams }: PageProps<"/admin/review">) {
  await protect({ role: "admin", returnTo: "/admin/review" });
  const params = await loadReviewSearchParams(searchParams);

  await getQueryClient().prefetchQuery(
    trpc.admin.review.list.queryOptions(toReviewListInput(params))
  );

  return (
    <HydrateClient>
      <ReviewQueue />
    </HydrateClient>
  );
}
