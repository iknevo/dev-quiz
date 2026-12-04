"use client";

import { useMutation } from "@tanstack/react-query";

import { useTRPC } from "@/services/trpc/client";

export function useReportQuestion() {
  const trpc = useTRPC();

  return useMutation(trpc.learner.reportQuestion.mutationOptions());
}
