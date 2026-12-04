"use client";

import "./globals.css";

/**
 * Errors in the root layout itself. It replaces the whole document, so it
 * brings its own <html>, styles and (dark) theme, and keeps dependencies minimal.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className="dark h-full">
      <body className="bg-background text-foreground flex min-h-full items-center justify-center p-6 font-sans">
        <title>Something broke · DevQuiz</title>
        <main className="border-pixel-shadow bg-card flex max-w-md flex-col gap-4 border-2 p-6">
          <h1 className="text-2xl font-bold">DevQuiz hit a snag</h1>
          <p>The app couldn&apos;t load. Try again in a moment.</p>
          <button
            type="button"
            onClick={() => retry()}
            className="border-pixel-shadow bg-primary text-primary-foreground self-start border-2 px-4 py-2 font-bold"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
