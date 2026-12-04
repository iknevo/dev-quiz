import type { CategoryProgress } from "../server/player-stats.service";
import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";
import { SegmentedProgress } from "@/components/common/segmented-progress";

import { CategoryIcon } from "@/features/core/components/category-icon";

/** Accuracy and coverage for every playable category, played or not. */
export function CategoryProgressList({
  categories,
  links = true,
}: {
  categories: CategoryProgress[];
  /** False on admin views of another user: the play and review links are the viewer's own. */
  links?: boolean;
}) {
  return (
    <PixelFrame title="progress.dat">
      {categories.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center">No categories are published yet.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {categories.map((c) => (
            <li key={c.id} className="flex items-center gap-3">
              <CategoryIcon icon={c.icon} color={c.color} />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="pixel-label text-sm">{c.name}</span>
                  <span className="text-muted-foreground text-xs">
                    {c.accuracy === null ? (
                      links ? (
                        <Link href={`/play/${c.slug}`} className="underline underline-offset-4">
                          Not played yet
                        </Link>
                      ) : (
                        "Not played yet"
                      )
                    ) : (
                      <>
                        {c.accuracy}% · seen {c.seen} of {c.questionCount}
                        {c.toReview > 0 && (
                          <>
                            {" · "}
                            {links ? (
                              <Link href="/review" className="underline underline-offset-4">
                                {c.toReview} to review
                              </Link>
                            ) : (
                              `${c.toReview} to review`
                            )}
                          </>
                        )}
                      </>
                    )}
                  </span>
                </div>
                <SegmentedProgress
                  label={`${c.name} accuracy`}
                  value={c.accuracy ?? 0}
                  max={100}
                  segments={20}
                  tone={c.accuracy === null ? "primary" : c.accuracy >= 70 ? "success" : "warning"}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </PixelFrame>
  );
}
