"use client";

import type { toQuestionListInput } from "../utils/question-search-params";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";

import { useTRPC } from "@/services/trpc/client";

export function useQuestionList(input: ReturnType<typeof toQuestionListInput>) {
  const trpc = useTRPC();

  return useQuery({
    ...trpc.admin.questions.list.queryOptions(input),
    placeholderData: keepPreviousData,
  });
}

export function useQuestionTags() {
  const trpc = useTRPC();

  return useQuery(trpc.admin.questions.tags.queryOptions());
}

export function useQuestion(id: string) {
  const trpc = useTRPC();

  return useSuspenseQuery(trpc.admin.questions.byId.queryOptions({ id }));
}

/** Writes refresh every question query and the category counts. */
export function useQuestionMutations() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const onSuccess = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: trpc.admin.questions.pathKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.admin.categories.pathKey() }),
    ]);

  return {
    create: useMutation(trpc.admin.questions.create.mutationOptions({ onSuccess })),
    update: useMutation(trpc.admin.questions.update.mutationOptions({ onSuccess })),
    setStatus: useMutation(trpc.admin.questions.setStatus.mutationOptions({ onSuccess })),
    remove: useMutation(trpc.admin.questions.delete.mutationOptions({ onSuccess })),
  };
}

export function useImportMutations() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  return {
    preview: useMutation(trpc.admin.questions.importPreview.mutationOptions()),
    commit: useMutation(
      trpc.admin.questions.importCommit.mutationOptions({
        onSuccess: () =>
          Promise.all([
            queryClient.invalidateQueries({ queryKey: trpc.admin.questions.pathKey() }),
            queryClient.invalidateQueries({ queryKey: trpc.admin.categories.pathKey() }),
          ]),
      })
    ),
  };
}

export function useExportQuestions() {
  const trpc = useTRPC();

  return useMutation(trpc.admin.questions.export.mutationOptions());
}
