import Link from "next/link";
import type * as React from "react";

import { Logo } from "@/components/icons/logo";

import { ThemeToggle } from "./theme-toggle";
import { VolumeControl } from "./volume-control";

/** `account` is a slot for the auth feature's user menu, so common components never import features. */
export function SiteHeader({ account }: { account?: React.ReactNode }) {
  return (
    <header className="border-pixel-shadow bg-background sticky top-0 z-40 border-b-2">
      {/* First focusable element: keyboard users jump past the header. Every page's <main> has id="main". */}
      <a
        href="#main"
        className="pixel-label bg-primary text-primary-foreground border-pixel-shadow focus-visible:outline-ring sr-only z-50 border-2 px-3 py-2 text-xs focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="outline-offset-4" aria-label="DevQuiz home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="ml-auto flex items-center gap-2">
          <Link
            href="/play"
            className="pixel-label text-foreground hover:text-primary hidden px-2 text-xs sm:inline"
          >
            Play
          </Link>
          {process.env.NODE_ENV !== "production" && (
            <Link
              href="/styleguide"
              className="pixel-label text-muted-foreground hover:text-foreground hidden px-2 text-xs sm:inline"
            >
              Styleguide
            </Link>
          )}
          <VolumeControl />
          <ThemeToggle />
          {account}
        </nav>
      </div>
    </header>
  );
}
