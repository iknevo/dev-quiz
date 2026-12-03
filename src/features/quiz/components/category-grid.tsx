import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";

import { CategoryIcon } from "@/features/core/components/category-icon";
import type { PlayableCategory } from "@/features/core/types/content.types";

/** The play screen's category picker. Categories with no published questions show but can't be picked. */
export function CategoryGrid({ categories }: { categories: PlayableCategory[] }) {
  if (categories.length === 0) {
    return (
      <PixelFrame title="no cartridges">
        <p className="text-muted-foreground py-6 text-center">
          No categories are published yet. Check back soon.
        </p>
      </PixelFrame>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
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
                {playable ? `${category.questionCount} questions` : "No questions yet"}
              </span>
            </div>
          </>
        );
        const tile =
          "border-pixel-shadow bg-card flex h-full items-center gap-4 border-2 p-4 text-left";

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
