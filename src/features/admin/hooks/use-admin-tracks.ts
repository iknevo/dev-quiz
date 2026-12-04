"use client";

import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";

import { useTRPC } from "@/services/trpc/client";

export function useAdminTracks() {
  const trpc = useTRPC();

  return useSuspenseQuery(trpc.admin.tracks.list.queryOptions());
}

/** Track changes refresh tracks and categories (categories are listed in track order). */
export function useTrackMutations() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const onSuccess = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: trpc.admin.tracks.pathKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.admin.categories.pathKey() }),
    ]);

  return {
    create: useMutation(trpc.admin.tracks.create.mutationOptions({ onSuccess })),
    update: useMutation(trpc.admin.tracks.update.mutationOptions({ onSuccess })),
    setPublished: useMutation(trpc.admin.tracks.setPublished.mutationOptions({ onSuccess })),
    move: useMutation(trpc.admin.tracks.move.mutationOptions({ onSuccess })),
    remove: useMutation(trpc.admin.tracks.delete.mutationOptions({ onSuccess })),
  };
}
