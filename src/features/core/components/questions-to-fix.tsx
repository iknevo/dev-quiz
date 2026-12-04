import {
  FIX_ACCURACY_BELOW,
  MIN_ANSWERS_TO_JUDGE,
  type QuestionToFix,
} from "../types/questions-to-fix.types";
import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";
import { RefreshButton } from "@/components/common/refresh-button";
import { SegmentedProgress } from "@/components/common/segmented-progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/** Published questions most players get wrong: worth checking for a wrong key or a misleading prompt. */
export function QuestionsToFix({
  questions,
  hrefFor = (id) => `/admin/questions/${id}`,
}: {
  questions: QuestionToFix[];
  /** Where each question links: its admin edit page, or a contributor's "propose edit" page. */
  hrefFor?: (id: string) => string;
}) {
  return (
    <PixelFrame title="questions to fix" actions={<RefreshButton />}>
      {questions.length === 0 ? (
        <p className="text-muted-foreground py-6 text-center">
          Nothing to fix. A question shows up here once it has {MIN_ANSWERS_TO_JUDGE}+ answers and
          fewer than {FIX_ACCURACY_BELOW}% of them are correct.
        </p>
      ) : (
        <>
          <p className="text-muted-foreground mb-3 text-sm">
            Questions most players get wrong: under {FIX_ACCURACY_BELOW}% correct, with at least{" "}
            {MIN_ANSWERS_TO_JUDGE} answers, lowest first. That often means a wrong answer key or a
            misleading prompt.
          </p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Question</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead className="w-40">Accuracy</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {questions.map((q) => (
                <TableRow key={q.id}>
                  <TableCell className="max-w-md whitespace-normal">
                    <Link
                      href={hrefFor(q.id)}
                      className="line-clamp-2 underline-offset-4 hover:underline"
                    >
                      {q.prompt}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{q.category}</TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <span className="text-sm tabular-nums">
                        {q.accuracy}% <span className="text-muted-foreground">of {q.answered}</span>
                      </span>
                      <SegmentedProgress
                        label={`${q.accuracy}% correct`}
                        value={q.accuracy}
                        max={100}
                        segments={10}
                        tone={q.accuracy < 30 ? "wrong" : q.accuracy < 60 ? "warning" : "success"}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}
    </PixelFrame>
  );
}
