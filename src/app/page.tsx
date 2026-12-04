import Link from "next/link";
import { Suspense } from "react";

import { PlayIcon } from "@/components/icons";
import { LogoMark } from "@/components/icons/logo";
import { buttonVariants } from "@/components/ui/button";

import { GameStats, GameStatsSkeleton } from "@/features/public/components/game-stats";

export default function LandingPage() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-8 p-8 text-center"
    >
      <LogoMark className="size-24" />
      <h1 className="text-4xl sm:text-5xl">DevQuiz</h1>
      <p className="text-muted-foreground max-w-prose text-lg">
        Practice frontend, backend, React, Next.js and more - one pixel at a time.
      </p>
      <Suspense fallback={<GameStatsSkeleton />}>
        <GameStats />
      </Suspense>
      <Link href="/play" className={buttonVariants({ size: "lg" })}>
        <PlayIcon />
        Press start
      </Link>
    </main>
  );
}
