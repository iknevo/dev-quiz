import { TRPCError } from "@trpc/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ArrowLeftIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";

import { QuizSetup } from "@/features/quiz/components/quiz-setup";
import { caller } from "@/services/trpc/server";

export const metadata: Metadata = {
  title: "Mixed quiz",
  description: "Questions from every category in a track, shuffled.",
};

/**
 * A track's mixed quiz: `?track=` picks the track, `?tag=` preselects a topic
 * (the profile's "practice" links). Without a track it goes to the only one,
 * or back to the play screen to pick.
 */
export default async function MixedSetupPage({ searchParams }: PageProps<"/play/mix">) {
  const { track: trackSlug, tag } = await searchParams;
  const api = await caller();

  if (typeof trackSlug !== "string") {
    const tracks = await api.quiz.tracks();

    if (tracks.length !== 1) redirect("/play");

    const params = new URLSearchParams({ track: tracks[0].slug });

    if (typeof tag === "string") params.set("tag", tag);
    redirect(`/play/mix?${params}`);
  }

  const mixed = await api.quiz.mixed({ trackSlug }).catch((error: unknown) => {
    if (error instanceof TRPCError && error.code === "NOT_FOUND") return null;
    throw error;
  });

  if (!mixed) notFound();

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
        track={mixed.track}
        counts={mixed.counts}
        initialTag={typeof tag === "string" ? tag : null}
      />
    </main>
  );
}
