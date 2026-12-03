import { cn } from "cn";
import type * as React from "react";

type PixelFrameProps = React.ComponentProps<"section"> & {
  title?: React.ReactNode;
  actions?: React.ReactNode;
  /** Tints the title bar. */
  tone?: "default" | "primary" | "success" | "destructive" | "accent";
};

const TONES = {
  default: "bg-muted text-foreground",
  primary: "bg-primary text-primary-foreground",
  success: "bg-success text-success-foreground",
  destructive: "bg-destructive text-destructive-foreground",
  accent: "bg-accent text-accent-foreground",
} as const;

/**
 * A retro window: a title bar with three "traffic light" pixels, a title, and
 * optional actions. Used for the quiz card, admin panels and the styleguide.
 */
export function PixelFrame({
  title,
  actions,
  tone = "default",
  className,
  children,
  ...props
}: PixelFrameProps) {
  return (
    <section
      data-slot="pixel-frame"
      className={cn(
        "pixel-shadow border-pixel-shadow bg-card text-card-foreground flex flex-col border-2",
        className
      )}
      {...props}
    >
      {(title || actions) && (
        <header
          className={cn(
            "border-pixel-shadow flex items-center gap-3 border-b-2 px-3 py-2",
            TONES[tone]
          )}
        >
          <span aria-hidden="true" className="flex gap-1">
            <span className="bg-destructive size-2 shadow-[0_0_0_1px_var(--pixel-shadow)]" />
            <span className="bg-accent size-2 shadow-[0_0_0_1px_var(--pixel-shadow)]" />
            <span className="bg-success size-2 shadow-[0_0_0_1px_var(--pixel-shadow)]" />
          </span>
          {title && <h2 className="flex-1 truncate text-xs tracking-widest">{title}</h2>}
          {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className="flex-1 p-4">{children}</div>
    </section>
  );
}
