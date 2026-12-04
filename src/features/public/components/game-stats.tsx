import { getGameStats } from "../server/game-stats.service";
import { connection } from "next/server";

import { PixelFrame } from "@/components/common/pixel-frame";
import { Skeleton } from "@/components/ui/skeleton";

const numberFormat = new Intl.NumberFormat("en");

const SLOTS = 3;

/**
 * Live numbers for the home page. Rendered per request; if the database can't
 * be reached the panel is left out rather than breaking the page.
 */
export async function GameStats() {
  await connection();

  const stats = await getGameStats().catch((error: unknown) => {
    console.error("Home page stats failed:", error);

    return null;
  });

  if (!stats || stats.questions === 0) return null;

  const items = [
    { label: "Questions", value: stats.questions },
    { label: "Categories", value: stats.categories },
    // A quiet week reads better as the all-time total than as a zero.
    stats.quizzesThisWeek > 0
      ? { label: "Quizzes this week", value: stats.quizzesThisWeek }
      : { label: "Quizzes played", value: stats.quizzesPlayed },
  ];

  return (
    <PixelFrame title="cartridge.info" className="w-full max-w-md text-left">
      <dl className="grid grid-cols-3 gap-3">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col-reverse items-center gap-1 text-center">
            <dt className="pixel-label text-muted-foreground text-[10px] leading-tight">
              {item.label}
            </dt>
            <dd className="pixel-label text-3xl tabular-nums">{numberFormat.format(item.value)}</dd>
          </div>
        ))}
      </dl>
    </PixelFrame>
  );
}

/** Same footprint as GameStats while it streams in. */
export function GameStatsSkeleton() {
  return (
    <PixelFrame title="cartridge.info" className="w-full max-w-md text-left" aria-busy="true">
      <div className="grid grid-cols-3 gap-3" aria-hidden="true">
        {Array.from({ length: SLOTS }, (_, key) => (
          <div key={key} className="flex flex-col items-center gap-2">
            <Skeleton className="h-8 w-14" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
    </PixelFrame>
  );
}
