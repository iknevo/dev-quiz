"use client";

import type { toUserListInput } from "../utils/user-search-params";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useTRPC } from "@/services/trpc/client";

export function useUserList(input: ReturnType<typeof toUserListInput>) {
  const trpc = useTRPC();

  return useQuery({
    ...trpc.admin.users.list.queryOptions(input),
    placeholderData: keepPreviousData,
  });
}

/** Every user write refreshes the user queries and the dashboard counts. */
export function useUserMutations() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const onSuccess = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: trpc.admin.users.pathKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.admin.dashboard.pathKey() }),
    ]);

  return {
    setRole: useMutation(trpc.admin.users.setRole.mutationOptions({ onSuccess })),
    ban: useMutation(trpc.admin.users.ban.mutationOptions({ onSuccess })),
    unban: useMutation(trpc.admin.users.unban.mutationOptions({ onSuccess })),
    revokeSessions: useMutation(trpc.admin.users.revokeSessions.mutationOptions({ onSuccess })),
  };
}
