import type { Metadata } from "next";
import Link from "next/link";

import { ArrowLeftIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";

import { QuizSetup } from "@/features/quiz/components/quiz-setup";
import { caller } from "@/services/trpc/server";

export const metadata: Metadata = {
  title: "Mixed quiz",
  description: "Questions from every category, shuffled.",
};

/** The mixed quiz's setup. `?tag=` preselects a topic (the profile's "practice" links). */
export default async function MixedSetupPage({ searchParams }: PageProps<"/play/mix">) {
  const { tag } = await searchParams;
  const counts = await (await caller()).quiz.mixed();

  return (
    <main id="main" className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-10">
      <Link
        href="/play"
        className={`${buttonVariants({ variant: "ghost", size: "sm" })} self-start`}
      >
        <ArrowLeftIcon />
        All categories
      </Link>
      <QuizSetup
        category={null}
        counts={counts}
        initialTag={typeof tag === "string" ? tag : null}
      />
    </main>
  );
}
