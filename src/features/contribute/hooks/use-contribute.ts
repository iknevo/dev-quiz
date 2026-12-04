"use client";

import type { toQuestionBrowseInput, toSubmissionListInput } from "../utils/search-params";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";

import { useTRPC } from "@/services/trpc/client";

/** Published categories: the question form's picker. */
export function useContributeCategories() {
  const trpc = useTRPC();

  return useSuspenseQuery(trpc.contribute.categories.queryOptions());
}

export function useMySubmissions(input: ReturnType<typeof toSubmissionListInput>) {
  const trpc = useTRPC();

  return useQuery({
    ...trpc.contribute.submissions.list.queryOptions(input),
    placeholderData: keepPreviousData,
  });
}

export function useMySubmission(id: string) {
  const trpc = useTRPC();

  return useSuspenseQuery(trpc.contribute.submissions.byId.queryOptions({ id }));
}

/** Sent-back and draft counts, for the nav. */
export function useMyOpenCounts() {
  const trpc = useTRPC();

  return useQuery(trpc.contribute.submissions.openCounts.queryOptions());
}

export function useBankQuestions(input: ReturnType<typeof toQuestionBrowseInput>) {
  const trpc = useTRPC();

  return useQuery({
    ...trpc.contribute.questions.list.queryOptions(input),
    placeholderData: keepPreviousData,
  });
}

export function useOpenReports(page: number) {
  const trpc = useTRPC();

  return useQuery({
    ...trpc.contribute.reports.queryOptions({ page }),
    placeholderData: keepPreviousData,
  });
}

/** Every write refreshes the contributor's submissions (list, detail, counts). */
export function useSubmissionMutations() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const onSuccess = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: trpc.contribute.submissions.pathKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.contribute.questions.pathKey() }),
    ]);
  const s = trpc.contribute.submissions;
  const c = trpc.contribute.proposedCategory;

  return {
    submitQuestion: useMutation(s.submitQuestion.mutationOptions({ onSuccess })),
    proposeEdit: useMutation(s.proposeEdit.mutationOptions({ onSuccess })),
    importPreview: useMutation(s.importPreview.mutationOptions()),
    submitImport: useMutation(s.submitImport.mutationOptions({ onSuccess })),
    reviseItem: useMutation(s.reviseItem.mutationOptions({ onSuccess })),
    withdrawItem: useMutation(s.withdrawItem.mutationOptions({ onSuccess })),
    remove: useMutation(s.delete.mutationOptions({ onSuccess })),
    createCategory: useMutation(c.create.mutationOptions({ onSuccess })),
    reviseCategory: useMutation(c.revise.mutationOptions({ onSuccess })),
    addDraftQuestion: useMutation(c.addQuestion.mutationOptions({ onSuccess })),
    draftImportPreview: useMutation(c.importPreview.mutationOptions()),
    draftImport: useMutation(c.import.mutationOptions({ onSuccess })),
    submitDraft: useMutation(c.submit.mutationOptions({ onSuccess })),
  };
}
