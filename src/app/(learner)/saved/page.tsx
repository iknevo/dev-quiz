import type { Metadata } from "next";
import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";
import { PlayIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";

import { protect } from "@/features/auth/utils/session";
import { SavedQuestions } from "@/features/learner/components/saved-questions";
import { caller } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Saved questions" };

export default async function SavedPage() {
  await protect({ returnTo: "/saved" });

  const saved = await (await caller()).learner.bookmarks.list();

  return (
    <main id="main" className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Saved questions</h1>
        <p className="text-muted-foreground">
          Questions you bookmarked during a quiz or on its results. Practice them any time.
        </p>
      </header>
      {saved.length === 0 ? (
        <PixelFrame title="empty slot">
          <div className="flex flex-col items-start gap-3">
            <p>
              Nothing saved yet. Press the bookmark on any question, during a quiz or on its
              results, to keep it here.
            </p>
            <Link href="/play" className={buttonVariants()}>
              <PlayIcon />
              Play a quiz
            </Link>
          </div>
        </PixelFrame>
      ) : (
        <SavedQuestions saved={saved} />
      )}
    </main>
  );
}
