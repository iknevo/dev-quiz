import { cn } from "cn";

import { Skeleton } from "@/components/ui/skeleton";

import { PixelFrame } from "./pixel-frame";

/**
 * A PixelFrame-shaped placeholder for loading states. Loading screens use a
 * plain wrapper, not <main>: while Next streams the page in, both briefly exist.
 */
export function FrameSkeleton({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <PixelFrame title="loading…" className={cn("w-full", className)}>
      <div className="flex flex-col gap-3" aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <Skeleton key={i} className={cn("h-5", i % 3 === 2 ? "w-2/3" : "w-full")} />
        ))}
      </div>
    </PixelFrame>
  );
}

/** Screen-reader announcement for a loading page. */
export function LoadingLabel({ children = "Loading…" }: { children?: string }) {
  return (
    <p role="status" className="sr-only">
      {children}
    </p>
  );
}
