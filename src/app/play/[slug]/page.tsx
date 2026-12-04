import type { Metadata } from "next";
import Link from "next/link";

import { ArrowLeftIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";

import { QuizSetup } from "@/features/quiz/components/quiz-setup";
import { orNotFound } from "@/features/quiz/server/load";
import { caller } from "@/services/trpc/server";

export async function generateMetadata({ params }: PageProps<"/play/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const category = await (await caller()).quiz.category({ slug }).catch(() => null);

  return { title: category ? `${category.name} quiz` : "Play" };
}

export default async function QuizSetupPage({ params }: PageProps<"/play/[slug]">) {
  const { slug } = await params;
  const category = await orNotFound(async () => (await caller()).quiz.category({ slug }));

  return (
    <main id="main" className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-10">
      <Link
        href="/play"
        className={`${buttonVariants({ variant: "ghost", size: "sm" })} self-start`}
      >
        <ArrowLeftIcon />
        All categories
      </Link>
      <QuizSetup category={category} counts={category} />
    </main>
  );
}
