import type { Metadata } from "next";
import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";
import { PlayIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";

import { protect } from "@/features/auth/utils/session";
import { ReviewLauncher } from "@/features/learner/components/review-launcher";
import { caller } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Review mistakes" };

export default async function ReviewPage() {
  await protect({ returnTo: "/review" });

  const summary = await (await caller()).learner.reviewSummary();

  return (
    <main id="main" className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Review mistakes</h1>
        <p className="text-muted-foreground">
          Questions you missed or ran out of time on. Get one right to clear it.
        </p>
      </header>
      {summary.total === 0 ? (
        <PixelFrame title="all clear" tone="success">
          <div className="flex flex-col items-start gap-3">
            <p>Nothing to review - nice! Missed questions land here after each quiz.</p>
            <Link href="/play" className={buttonVariants()}>
              <PlayIcon />
              Play a quiz
            </Link>
          </div>
        </PixelFrame>
      ) : (
        <ReviewLauncher summary={summary} />
      )}
    </main>
  );
}
