import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

/**
 * A list's filters: the search box on its own full-width line (with "Clear
 * filters" beside it while any filter is set), and the dropdowns below in an
 * even grid, two per row on phones and four on wider screens, so nothing wraps
 * into a ragged last line. Give each dropdown `className="w-full"`.
 */
export function FilterBar({
  search,
  onClear,
  children,
}: {
  search: ReactNode;
  /** Shown as "Clear filters" when set; pass it only while something is filtered. */
  onClear?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">{search}</div>
        {onClear && (
          <Button variant="ghost" size="sm" onClick={onClear}>
            Clear filters
          </Button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{children}</div>
    </div>
  );
}
