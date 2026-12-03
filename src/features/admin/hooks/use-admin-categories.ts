"use client";

import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";

import { useTRPC } from "@/services/trpc/client";

export function useAdminCategories() {
  const trpc = useTRPC();

  return useSuspenseQuery(trpc.admin.categories.list.queryOptions());
}

/** Every category mutation refreshes the category list (and the question counts in it). */
export function useCategoryMutations() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const onSuccess = () =>
    queryClient.invalidateQueries({ queryKey: trpc.admin.categories.pathKey() });

  const listKey = trpc.admin.categories.list.queryKey();

  return {
    create: useMutation(trpc.admin.categories.create.mutationOptions({ onSuccess })),
    update: useMutation(trpc.admin.categories.update.mutationOptions({ onSuccess })),
    /**
     * Optimistic: the switch flips at once, rolls back if the server refuses,
     * and the list re-syncs either way.
     */
    setPublished: useMutation(
      trpc.admin.categories.setPublished.mutationOptions({
        onMutate: async ({ id, isPublished }) => {
          await queryClient.cancelQueries({ queryKey: listKey });

          const previous = queryClient.getQueryData(listKey);

          queryClient.setQueryData(listKey, (list) =>
            list?.map((c) => (c.id === id ? { ...c, isPublished } : c))
          );

          return { previous };
        },
        onError: (_error, _input, context) => {
          if (context?.previous) queryClient.setQueryData(listKey, context.previous);
        },
        onSettled: onSuccess,
      })
    ),
    move: useMutation(trpc.admin.categories.move.mutationOptions({ onSuccess })),
    remove: useMutation(trpc.admin.categories.delete.mutationOptions({ onSuccess })),
  };
}
