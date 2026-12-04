import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { QuizRunner } from "@/features/quiz/components/quiz-runner";
import { orNotFound } from "@/features/quiz/server/load";
import { caller } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Quiz", robots: { index: false } };

export default async function QuizPage({ params }: PageProps<"/quiz/[attemptId]">) {
  const { attemptId } = await params;

  if (!/^[a-f\d]{24}$/i.test(attemptId)) notFound();

  const api = await caller();
  let state = await orNotFound(() => api.quiz.state({ attemptId }));

  if (state.finished) redirect(`/quiz/${attemptId}/results`);

  // A fresh attempt: serve the first question here so the runner always starts with one.
  if (!state.current) {
    const served = await api.quiz.next({ attemptId });

    if (!served) redirect(`/quiz/${attemptId}/results`);
    state = await api.quiz.state({ attemptId });
  }

  return (
    <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:py-10">
      <QuizRunner initial={state} />
    </main>
  );
}
