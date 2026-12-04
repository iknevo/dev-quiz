"use client";

import { useMutation } from "@tanstack/react-query";

import { useTRPC } from "@/services/trpc/client";

/** The quiz calls. The runner keeps its own state, so nothing here is cached. */
export function useQuizMutations() {
  const trpc = useTRPC();

  return {
    start: useMutation(trpc.quiz.start.mutationOptions()),
    startReview: useMutation(trpc.quiz.startReview.mutationOptions()),
    next: useMutation(trpc.quiz.next.mutationOptions()),
    answer: useMutation(trpc.quiz.answer.mutationOptions()),
    finish: useMutation(trpc.quiz.finish.mutationOptions()),
  };
}
