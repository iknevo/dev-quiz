import { cn } from "cn";
import type * as React from "react";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "pixel-inset border-input bg-background placeholder:text-muted-foreground focus-visible:outline-ring aria-invalid:border-destructive flex field-sizing-content min-h-20 w-full border-2 px-3 py-2 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
