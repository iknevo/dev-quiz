"use client";

import type { toReviewListInput } from "../utils/review-search-params";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";

import { useTRPC } from "@/services/trpc/client";

export function useReviewQueue(input: ReturnType<typeof toReviewListInput>) {
  const trpc = useTRPC();

  return useQuery({
    ...trpc.admin.review.list.queryOptions(input),
    placeholderData: keepPreviousData,
  });
}

export function useReview(id: string) {
  const trpc = useTRPC();

  return useSuspenseQuery(trpc.admin.review.byId.queryOptions({ id }));
}

/** Submissions waiting for a decision, for the nav badge. */
export function usePendingReviewCount() {
  const trpc = useTRPC();

  return useQuery(trpc.admin.review.pendingCount.queryOptions());
}

/** Decisions change the queue, the dashboard and (on approval) questions and categories. */
export function useDecide() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  return useMutation(
    trpc.admin.review.decide.mutationOptions({
      onSettled: () =>
        Promise.all(
          [
            trpc.admin.review,
            trpc.admin.dashboard,
            trpc.admin.questions,
            trpc.admin.categories,
          ].map((router) => queryClient.invalidateQueries({ queryKey: router.pathKey() }))
        ),
    })
  );
}
