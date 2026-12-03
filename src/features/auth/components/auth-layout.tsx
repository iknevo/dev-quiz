import type * as React from "react";

import { BookOpenIcon, ChartIcon, ReloadIcon } from "@/components/icons";
import { LogoMark } from "@/components/icons/logo";

import { AuthBackground } from "./auth-background";

const PERKS = [
  { icon: BookOpenIcon, text: "An explanation after every answer" },
  { icon: ReloadIcon, text: "Missed questions come back for review" },
  { icon: ChartIcon, text: "Accuracy tracked per category" },
];

/**
 * Two-column auth layout. The left panel is always dark and shows the Pixel
 * Blast background with a short pitch over it; it's hidden on small screens.
 * The page's content goes on the right.
 */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main className="grid flex-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      {/* `dark` pins this panel to the dark palette, even in light mode. */}
      <aside className="dark border-pixel-shadow bg-background text-foreground relative hidden overflow-hidden border-r-2 lg:block">
        <AuthBackground />
        {/* Scrim so the copy stays readable over the brightest pixels. */}
        <div
          aria-hidden="true"
          className="from-background via-background/70 pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t to-transparent"
        />
        <div className="pointer-events-none relative flex h-full flex-col justify-between gap-10 p-10 xl:p-14">
          <LogoMark className="size-12" />
          <div className="flex max-w-md flex-col gap-6">
            <p className="pixel-label text-3xl leading-tight xl:text-4xl">
              Practice that <span className="text-accent">actually sticks.</span>
            </p>
            <ul className="flex flex-col gap-3 text-sm">
              {PERKS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3">
                  <span className="border-pixel-shadow bg-muted text-accent flex size-8 shrink-0 items-center justify-center border-2">
                    <Icon className="size-6" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>

      <section className="flex flex-col items-center justify-center px-4 py-6 sm:px-8 sm:py-8">
        <div className="flex w-full max-w-sm flex-col gap-5">
          <header className="flex flex-col gap-2">
            <h1 className="text-2xl sm:text-3xl">{title}</h1>
            {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
          </header>
          {children}
          {footer && (
            <div className="border-border text-muted-foreground border-t-2 border-dashed pt-5 text-sm">
              {footer}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

/** "or" divider between the OAuth buttons and the email form. */
export function AuthDivider() {
  return (
    <div className="flex items-center gap-3" aria-hidden="true">
      <span className="border-border h-0 flex-1 border-t-2 border-dashed" />
      <span className="pixel-label text-muted-foreground text-xs">or</span>
      <span className="border-border h-0 flex-1 border-t-2 border-dashed" />
    </div>
  );
}
