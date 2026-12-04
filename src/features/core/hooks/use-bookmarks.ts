"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useTRPC } from "@/services/trpc/client";

/** The signed-in player's saved question ids, shared by every bookmark toggle on a page. */
export function useBookmarkIds(enabled = true) {
  const trpc = useTRPC();

  return useQuery({ ...trpc.learner.bookmarks.ids.queryOptions(), enabled });
}

/** Saves or un-saves a question, updating the shared ids right away. */
export function useToggleBookmark() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const idsKey = trpc.learner.bookmarks.ids.queryKey();

  return useMutation(
    trpc.learner.bookmarks.toggle.mutationOptions({
      onMutate: async ({ questionId }) => {
        await queryClient.cancelQueries({ queryKey: idsKey });
        const previous = queryClient.getQueryData(idsKey);

        queryClient.setQueryData(idsKey, (ids = []) =>
          ids.includes(questionId) ? ids.filter((id) => id !== questionId) : [...ids, questionId]
        );

        return { previous };
      },
      onError: (_error, _input, context) => {
        queryClient.setQueryData(idsKey, context?.previous);
      },
      onSettled: () => queryClient.invalidateQueries({ queryKey: idsKey }),
    })
  );
}
