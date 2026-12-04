"use client";

import { useRouter } from "next/navigation";
import { startTransition, useCallback } from "react";

import { leavesPage, startNavigationProgress } from "@/components/common/navigation-progress";

/**
 * Navigate after an action (a started quiz, a saved form). Use it instead of a
 * bare `router.push`: it shows the navigation progress bar while the server
 * renders the next page. For plain navigation, use `<Link>`.
 */
export function useNavigate() {
  const router = useRouter();

  return useCallback(
    (href: string, { replace = false }: { replace?: boolean } = {}) => {
      if (leavesPage(href)) startNavigationProgress();
      startTransition(() => (replace ? router.replace(href) : router.push(href)));
    },
    [router]
  );
}
