"use client";

import type { toReportListInput } from "../utils/report-search-params";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useTRPC } from "@/services/trpc/client";

export function useReportList(input: ReturnType<typeof toReportListInput>) {
  const trpc = useTRPC();

  return useQuery({
    ...trpc.admin.reports.list.queryOptions(input),
    placeholderData: keepPreviousData,
  });
}

/** Status changes refresh the inbox and the dashboard's open count. */
export function useSetReportStatus() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  return useMutation(
    trpc.admin.reports.setStatus.mutationOptions({
      onSuccess: () =>
        Promise.all([
          queryClient.invalidateQueries({ queryKey: trpc.admin.reports.pathKey() }),
          queryClient.invalidateQueries({ queryKey: trpc.admin.dashboard.pathKey() }),
        ]),
    })
  );
}
