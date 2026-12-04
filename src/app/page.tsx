import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";
import { PlayIcon } from "@/components/icons";
import { LogoMark } from "@/components/icons/logo";
import { buttonVariants } from "@/components/ui/button";

import { HealthBadge } from "@/features/public/components/health-badge";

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
      <PixelFrame title="system status" className="w-full max-w-sm text-left">
        <HealthBadge />
      </PixelFrame>
      <Link href="/play" className={buttonVariants({ size: "lg" })}>
        <PlayIcon />
        Press start
      </Link>
    </main>
  );
}
