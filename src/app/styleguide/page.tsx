import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StyleguideShowcase } from "@/features/styleguide/components/showcase";

export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false },
};

/** Dev-only catalogue of the pixel design system. */
export default function StyleguidePage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main id="main" className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl">Styleguide</h1>
        <p className="text-muted-foreground">
          Every component in the pixel design system. Toggle the theme from the header.
        </p>
      </header>
      <StyleguideShowcase />
    </main>
  );
}
