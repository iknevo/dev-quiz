import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";

import { CategoryIcon } from "@/features/core/components/category-icon";
import type { PlayableCategory, Track } from "@/features/core/types/content.types";

const questions = (n: number) => `${n} question${n === 1 ? "" : "s"}`;

/**
 * One track's categories on the play screen, led by its mixed quiz when more
 * than one category has questions. Categories with no published questions
 * show but can't be picked. Pass `showMix={false}` when `categories` is only
 * part of the track (a search result), since the mix always draws from all of it.
 */
export function CategoryGrid({
  track,
  categories,
  showMix = true,
}: {
  track: Track;
  categories: PlayableCategory[];
  showMix?: boolean;
}) {
  if (categories.length === 0) {
    return (
      <PixelFrame title="no cartridges">
        <p className="text-muted-foreground py-6 text-center">
          No categories are published yet. Check back soon.
        </p>
      </PixelFrame>
    );
  }

  const tile = "border-pixel-shadow bg-card flex h-full items-center gap-4 border-2 p-4 text-left";
  const playableCount = categories.filter((c) => c.questionCount > 0).length;

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {showMix && playableCount > 1 && (
        <li>
          <Link
            href={`/play/mix?track=${encodeURIComponent(track.slug)}`}
            className={`${tile} pixel-shadow pixel-press hover:bg-muted outline-offset-4`}
          >
            <CategoryIcon icon="grid" color={track.color} size="lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="pixel-label text-base">Mix {track.name}</span>
              <span className="text-muted-foreground text-sm">
                Questions from every {track.name} category, shuffled.
              </span>
              <span className="pixel-label text-muted-foreground mt-1 text-[10px]">
                {questions(categories.reduce((sum, c) => sum + c.questionCount, 0))}
              </span>
            </div>
          </Link>
        </li>
      )}
      {categories.map((category) => {
        const playable = category.questionCount > 0;
        const body = (
          <>
            <CategoryIcon icon={category.icon} color={category.color} size="lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="pixel-label text-base">{category.name}</span>
              {category.description && (
                <span className="text-muted-foreground text-sm">{category.description}</span>
              )}
              <span className="pixel-label text-muted-foreground mt-1 text-[10px]">
                {playable ? questions(category.questionCount) : "No questions yet"}
              </span>
            </div>
          </>
        );
        return (
          <li key={category.id}>
            {playable ? (
              <Link
                href={`/play/${category.slug}`}
                className={`${tile} pixel-shadow pixel-press hover:bg-muted outline-offset-4`}
              >
                {body}
              </Link>
            ) : (
              <div aria-disabled="true" className={`${tile} opacity-60`}>
                {body}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
