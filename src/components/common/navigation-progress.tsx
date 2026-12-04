"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/*
 * Most routes render on the server and aren't prefetched (they have no
 * loading.tsx, which would turn their privacy 404s into 200s), so a click can
 * wait a moment before anything changes. This bar shows that the click
 * registered. A tiny store lets `useNavigate` start it for programmatic
 * navigations; links start it from a document-level click listener.
 */
type Listener = (pending: boolean) => void;

const listeners = new Set<Listener>();

function setPending(pending: boolean) {
  for (const listener of listeners) listener(pending);
}

/** Show the bar until the URL changes (or 10 s pass). */
export function startNavigationProgress() {
  setPending(true);
}

/** Whether following this URL leaves the current page (not just a hash jump). */
export function leavesPage(href: string) {
  const url = new URL(href, window.location.href);

  return (
    url.origin === window.location.origin &&
    (url.pathname !== window.location.pathname || url.search !== window.location.search)
  );
}

/** Delay before the bar shows: prefetched navigations finish sooner and never flash it. */
const SHOW_AFTER_MS = 100;
const GIVE_UP_AFTER_MS = 10_000;

export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, setPendingState] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    listeners.add(setPendingState);

    return () => {
      listeners.delete(setPendingState);
    };
  }, []);

  // The new URL is in: the navigation is done.
  useEffect(() => {
    setPending(false);
  }, [pathname, searchParams]);

  // Plain left clicks on same-site links that go somewhere else.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const link = (event.target as Element | null)?.closest?.("a[href]");

      if (!(link instanceof HTMLAnchorElement)) return;
      if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      if (leavesPage(link.href)) setPending(true);
    };

    document.addEventListener("click", onClick, true);

    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!pending) {
      const hide = setTimeout(() => setVisible(false), 0);

      return () => clearTimeout(hide);
    }

    const show = setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    const giveUp = setTimeout(() => setPending(false), GIVE_UP_AFTER_MS);

    return () => {
      clearTimeout(show);
      clearTimeout(giveUp);
    };
  }, [pending]);

  if (!visible) return null;

  return (
    <div
      data-slot="nav-progress"
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-1"
    >
      <div className="bg-primary animate-nav-progress border-pixel-shadow h-full border-b-2 motion-reduce:w-full motion-reduce:animate-none" />
    </div>
  );
}
