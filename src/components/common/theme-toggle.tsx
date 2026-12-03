"use client";

import { useTheme } from "next-themes";

import { MoonIcon, SunIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

/** Both icons are always rendered and CSS shows the right one, so there is no hydration mismatch. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Toggle theme"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <SunIcon className="hidden dark:block" />
      <MoonIcon className="dark:hidden" />
    </Button>
  );
}
