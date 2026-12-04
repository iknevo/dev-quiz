import type { HistoryEntry } from "../server/player-stats.service";
import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";
import { RefreshButton } from "@/components/common/refresh-button";
import { ChevronLeftIcon, ChevronRightIcon, ClockIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { CategoryIcon } from "@/features/core/components/category-icon";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

type History = { items: HistoryEntry[]; total: number; page: number; pageCount: number };

/**
 * Finished quizzes with page links. `pageHref` builds the URL for a page.
 * `linkResults` links rows to their results, which only the player can open.
 */
export function HistoryTable({
  history,
  pageHref,
  linkResults = true,
}: {
  history: History;
  pageHref: (page: number) => string;
  linkResults?: boolean;
}) {
  return (
    <PixelFrame title={`history.log · ${history.total}`} actions={<RefreshButton />}>
      {history.items.length === 0 ? (
        <p className="text-muted-foreground py-4 text-center">No finished quizzes yet.</p>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quiz</TableHead>
                <TableHead className="text-right">Score</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Correct</TableHead>
                <TableHead className="hidden md:table-cell">Played</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.items.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>
                    {linkResults ? (
                      <Link
                        href={`/quiz/${entry.id}/results`}
                        className="flex items-center gap-3 underline-offset-4 hover:underline"
                      >
                        <HistoryLabel entry={entry} />
                      </Link>
                    ) : (
                      <div className="flex items-center gap-3">
                        <HistoryLabel entry={entry} />
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {entry.score} / {entry.maxScore}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {entry.correct} / {entry.total}
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden md:table-cell">
                    {dateFormat.format(entry.finishedAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {history.pageCount > 1 && (
            <nav aria-label="History pages" className="mt-4 flex items-center justify-end gap-2">
              {history.page > 1 ? (
                <Link
                  href={pageHref(history.page - 1)}
                  aria-label="Newer"
                  className={buttonVariants({ variant: "outline", size: "icon-sm" })}
                >
                  <ChevronLeftIcon />
                </Link>
              ) : null}
              <span className="pixel-label text-xs">
                Page {history.page} / {history.pageCount}
              </span>
              {history.page < history.pageCount ? (
                <Link
                  href={pageHref(history.page + 1)}
                  aria-label="Older"
                  className={buttonVariants({ variant: "outline", size: "icon-sm" })}
                >
                  <ChevronRightIcon />
                </Link>
              ) : null}
            </nav>
          )}
        </>
      )}
    </PixelFrame>
  );
}

function HistoryLabel({ entry }: { entry: HistoryEntry }) {
  return (
    <>
      <CategoryIcon icon={entry.icon} color={entry.color} />
      <span className="flex flex-col">
        <span>{entry.label}</span>
        {entry.timed && (
          <span className="text-muted-foreground flex items-center gap-1 text-xs">
            <ClockIcon className="pixelated size-6" aria-hidden="true" />
            Timed
          </span>
        )}
      </span>
    </>
  );
}
