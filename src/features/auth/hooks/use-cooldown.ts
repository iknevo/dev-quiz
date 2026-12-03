"use client";

import { useEffect, useState } from "react";

/**
 * A countdown in seconds that starts at `seconds` (the email was just sent).
 * `restart()` starts it over after a resend.
 */
export function useCooldown(seconds: number) {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = window.setTimeout(() => setRemaining((r) => r - 1), 1000);

    return () => window.clearTimeout(timer);
  }, [remaining]);

  return { remaining, ready: remaining <= 0, restart: () => setRemaining(seconds) };
}
