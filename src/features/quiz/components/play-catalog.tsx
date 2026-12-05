"use client";

import { useEffect, useRef, useState } from "react";

import { Kbd } from "@/components/common/kbd";
import { PixelFrame } from "@/components/common/pixel-frame";
import { SearchIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { PlayableTrack } from "@/features/core/types/content.types";
import { CategoryGrid } from "@/features/quiz/components/category-grid";
import { matchesQuery } from "@/features/quiz/utils/catalog-search";

/**
 * Every track and its categories on one page, with a search box that filters
 * them as you type (`matchesQuery`: forgiving about case, spaces and word
 * order). A category matches on its name, description and track name; a query
 * that matches the track's name alone shows all of it, mixed quiz included.
 * Tracks with nothing left hide. `/` focuses the box from anywhere on the page.
 */
export function PlayCatalog({ tracks }: { tracks: PlayableTrack[] }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const q = query.trim();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName ?? "");

      if (event.key !== "/" || typing || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      input.current?.focus();
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = tracks
    .map((track) => {
      if (matchesQuery(q, [track.name]))
        return { track, categories: track.categories, whole: true };

      const categories = track.categories.filter((c) =>
        matchesQuery(q, [track.name, c.name, c.description, c.slug])
      );

      return { track, categories, whole: false };
    })
    .filter((result) => result.categories.length > 0);

  const matches = results.reduce((sum, r) => sum + r.categories.length, 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <div className="relative">
          <SearchIcon
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-2 size-6 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            ref={input}
            type="search"
            aria-label="Search tracks and categories"
            aria-keyshortcuts="/"
            placeholder="Search tracks and categories…"
            className="h-11 pr-10 pl-10"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setQuery("");
            }}
          />
          {!query && (
            <Kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 sm:inline-flex">
              /
            </Kbd>
          )}
        </div>
        <p className="text-muted-foreground text-sm" aria-live="polite">
          {q ? `${matches} ${matches === 1 ? "category matches" : "categories match"} “${q}”` : ""}
        </p>
      </div>

      {results.length === 0 ? (
        <PixelFrame title="no match">
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <p className="text-muted-foreground">No track or category matches “{q}”.</p>
            <Button variant="outline" size="sm" onClick={() => setQuery("")}>
              Clear search
            </Button>
          </div>
        </PixelFrame>
      ) : (
        results.map(({ track, categories, whole }) => (
          <section
            key={track.id}
            aria-labelledby={`track-${track.slug}`}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1">
              <h2 id={`track-${track.slug}`} className="text-2xl">
                {track.name}
              </h2>
              {track.description && (
                <p className="text-muted-foreground text-sm">{track.description}</p>
              )}
            </div>
            <CategoryGrid track={track} categories={categories} showMix={whole} />
          </section>
        ))
      )}
    </div>
  );
}
