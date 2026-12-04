import type { Overview } from "../server/learner.service";
import Link from "next/link";

export function StatTiles({ overview }: { overview: Overview }) {
  const tiles = [
    { label: "Quizzes", value: overview.quizzes },
    { label: "Answered", value: overview.answered },
    { label: "Accuracy", value: overview.accuracy === null ? "—" : `${overview.accuracy}%` },
    { label: "To review", value: overview.toReview, href: overview.toReview ? "/review" : null },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.label} className="border-border bg-card border-2 p-3">
          <dt className="pixel-label text-muted-foreground text-[10px]">{tile.label}</dt>
          <dd className="pixel-label mt-1 text-lg tabular-nums">
            {tile.href ? (
              <Link href={tile.href} className="underline underline-offset-4">
                {tile.value}
              </Link>
            ) : (
              tile.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
