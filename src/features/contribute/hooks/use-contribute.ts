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

/** Published tracks: a proposed category's track picker. */
export function useContributeTracks() {
  const trpc = useTRPC();

  return useSuspenseQuery(trpc.contribute.tracks.queryOptions());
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
  /**
   * After a withdraw or delete. When the submission is gone, its open page must
   * not refetch it (NOT_FOUND would hit the error boundary): the caller
   * navigates away, and only the list, the counts and the bank refresh.
   */
  const onRemoved = (id: string, gone: boolean) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: s.list.pathKey() }),
      queryClient.invalidateQueries({ queryKey: s.openCounts.pathKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.contribute.questions.pathKey() }),
      ...(gone ? [] : [queryClient.invalidateQueries({ queryKey: s.byId.queryKey({ id }) })]),
    ]);

  return {
    submitQuestion: useMutation(s.submitQuestion.mutationOptions({ onSuccess })),
    proposeEdit: useMutation(s.proposeEdit.mutationOptions({ onSuccess })),
    importPreview: useMutation(s.importPreview.mutationOptions()),
    submitImport: useMutation(s.submitImport.mutationOptions({ onSuccess })),
    reviseItem: useMutation(s.reviseItem.mutationOptions({ onSuccess })),
    withdrawItem: useMutation(
      s.withdrawItem.mutationOptions({
        onSuccess: (result, { id }) => onRemoved(id, result.deleted),
      })
    ),
    remove: useMutation(
      s.delete.mutationOptions({ onSuccess: (_, { id }) => onRemoved(id, true) })
    ),
    createCategory: useMutation(c.create.mutationOptions({ onSuccess })),
    reviseCategory: useMutation(c.revise.mutationOptions({ onSuccess })),
    addDraftQuestion: useMutation(c.addQuestion.mutationOptions({ onSuccess })),
    draftImportPreview: useMutation(c.importPreview.mutationOptions()),
    draftImport: useMutation(c.import.mutationOptions({ onSuccess })),
    submitDraft: useMutation(c.submit.mutationOptions({ onSuccess })),
  };
}
