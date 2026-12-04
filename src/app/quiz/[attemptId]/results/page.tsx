import { TRPCError } from "@trpc/server";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ResultsView } from "@/features/quiz/components/results-view";
import { orNotFound } from "@/features/quiz/server/load";
import { caller } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Results", robots: { index: false } };

export default async function ResultsPage({ params }: PageProps<"/quiz/[attemptId]/results">) {
  const { attemptId } = await params;

  if (!/^[a-f\d]{24}$/i.test(attemptId)) notFound();

  const results = await orNotFound(async () =>
    (await caller()).quiz.results({ attemptId }).catch((error: unknown) => {
      // Not finished yet: back to the quiz.
      if (error instanceof TRPCError && error.code === "PRECONDITION_FAILED") {
        redirect(`/quiz/${attemptId}`);
      }
      throw error;
    })
  );

  return (
    <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:py-10">
      <ResultsView results={results} />
    </main>
  );
}
