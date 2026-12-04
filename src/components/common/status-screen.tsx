import type * as React from "react";

import { PixelFrame } from "./pixel-frame";

/** A full-page "something's off" screen: 404s, errors, empty dead ends. */
export function StatusScreen({
  code,
  title,
  children,
  actions,
  tone = "accent",
}: {
  /** Big pixel text above the frame, e.g. "404". */
  code?: string;
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  tone?: "accent" | "destructive";
}) {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center"
    >
      {code && (
        <p aria-hidden="true" className="pixel-heading text-primary text-7xl sm:text-8xl">
          {code}
        </p>
      )}
      <PixelFrame title={title} tone={tone} className="w-full text-left">
        <div className="flex flex-col gap-4">
          <div className="text-base">{children}</div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      </PixelFrame>
    </main>
  );
}
