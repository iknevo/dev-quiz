"use client";

import { cn } from "cn";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { ReloadIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

/**
 * Reloads a table's data. With `onRefresh` (a query's refetch) it reloads just
 * that data; without, it re-renders the server page (`router.refresh()`), for
 * tables rendered on the server. `refreshing` also spins the icon while a
 * background fetch (a filter or page change) is running.
 */
export function RefreshButton({
  onRefresh,
  refreshing = false,
  className,
}: {
  onRefresh?: () => Promise<unknown>;
  refreshing?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const busy = pending || refreshing;

  return (
    <Button
      type="button"
      variant="ghost"
      size="xs"
      className={cn("shrink-0", className)}
      disabled={busy}
      aria-busy={busy}
      onClick={() =>
        startTransition(async () => {
          if (onRefresh) await onRefresh();
          else router.refresh();
        })
      }
    >
      {/* 24px: pixelarticons blur at 12px. */}
      <ReloadIcon className={cn("size-6", busy && "animate-pixel-spin")} aria-hidden="true" />
      {busy ? "Loading" : "Refresh"}
    </Button>
  );
}
