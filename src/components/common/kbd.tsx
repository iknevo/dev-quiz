import { cn } from "cn";
import type * as React from "react";

export function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "pixel-label border-border bg-muted text-muted-foreground inline-flex h-6 min-w-6 items-center justify-center border-2 border-b-4 px-1 text-[10px]",
        className
      )}
      {...props}
    />
  );
}
