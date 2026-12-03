import Link from "next/link";

import { Logo } from "@/components/icons/logo";

import { ThemeToggle } from "./theme-toggle";
import { VolumeControl } from "./volume-control";

export function SiteHeader() {
  return (
    <header className="border-pixel-shadow bg-background sticky top-0 z-40 border-b-2">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="outline-offset-4" aria-label="DevQuiz home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="ml-auto flex items-center gap-2">
          {process.env.NODE_ENV !== "production" && (
            <Link
              href="/styleguide"
              className="pixel-label text-muted-foreground hover:text-foreground px-2 text-xs"
            >
              Styleguide
            </Link>
          )}
          <VolumeControl />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
