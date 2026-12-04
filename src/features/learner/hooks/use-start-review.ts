"use client";

import { useMutation } from "@tanstack/react-query";

import { useTRPC } from "@/services/trpc/client";

export function useStartReview() {
  const trpc = useTRPC();

  return useMutation(trpc.quiz.startReview.mutationOptions());
}
