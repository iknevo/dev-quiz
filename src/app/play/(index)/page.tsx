import type { Metadata } from "next";

import { PixelFrame } from "@/components/common/pixel-frame";

import { CategoryGrid } from "@/features/quiz/components/category-grid";
import { caller } from "@/services/trpc/server";

export const metadata: Metadata = {
  title: "Play",
  description: "Pick a category and practice.",
};

export default async function PlayPage() {
  const tracks = await (await caller()).quiz.tracks();

  return (
    <main id="main" className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Select a stage</h1>
        <p className="text-muted-foreground">
          Every answer comes with an explanation. Guests can play; sign in to keep your progress.
        </p>
      </header>
      {tracks.length === 0 ? (
        <PixelFrame title="no cartridges">
          <p className="text-muted-foreground py-6 text-center">
            No categories are published yet. Check back soon.
          </p>
        </PixelFrame>
      ) : (
        tracks.map((track) => (
          <section
            key={track.id}
            aria-labelledby={`track-${track.slug}`}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1">
              <h2 id={`track-${track.slug}`} className="text-2xl">
                {track.name}
              </h2>
              {track.description && (
                <p className="text-muted-foreground text-sm">{track.description}</p>
              )}
            </div>
            <CategoryGrid track={track} categories={track.categories} />
          </section>
        ))
      )}
    </main>
  );
}
