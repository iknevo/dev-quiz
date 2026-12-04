import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";

import { ArrowLeftIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";

import { QuizSetup } from "@/features/quiz/components/quiz-setup";
import { orNotFound } from "@/features/quiz/server/load";
import { caller } from "@/services/trpc/server";

/** One lookup per request, shared by the metadata and the page. */
const loadCategory = cache(async (slug: string) => (await caller()).quiz.category({ slug }));

export async function generateMetadata({ params }: PageProps<"/play/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const category = await loadCategory(slug).catch(() => null);

  return { title: category ? `${category.name} quiz` : "Play" };
}

export default async function QuizSetupPage({ params }: PageProps<"/play/[slug]">) {
  const { slug } = await params;
  const category = await orNotFound(() => loadCategory(slug));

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
