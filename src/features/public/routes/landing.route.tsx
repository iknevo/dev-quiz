import { PixelFrame } from "@/components/common/pixel-frame";
import { LogoMark } from "@/components/icons/logo";

import { HealthBadge } from "@/features/public/components/health-badge";

export default function LandingRoute() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-8 p-8 text-center">
      <LogoMark className="size-24" />
      <h1 className="text-4xl sm:text-5xl">DevQuiz</h1>
      <p className="text-muted-foreground max-w-prose text-lg">
        Practice frontend, backend, React, Next.js and more - one pixel at a time.
      </p>
      <PixelFrame title="system status" className="w-full max-w-sm text-left">
        <HealthBadge />
      </PixelFrame>
      <p className="pixel-label animate-blink text-sm">Press start · coming soon</p>
    </main>
  );
}
