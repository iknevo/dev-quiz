import type { Metadata } from "next";

import { CategoryGrid } from "@/features/quiz/components/category-grid";
import { caller } from "@/services/trpc/server";

export const metadata: Metadata = {
  title: "Play",
  description: "Pick a category and practice.",
};

export default async function PlayPage() {
  const categories = await (await caller()).quiz.categories();

  return (
    <main id="main" className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Select a stage</h1>
        <p className="text-muted-foreground">
          Every answer comes with an explanation. Guests can play; sign in to keep your progress.
        </p>
      </header>
      <CategoryGrid categories={categories} />
    </main>
  );
}
