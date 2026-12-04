import type { AttemptResults, ResultItem } from "../server/attempts.service";
import { optionOutcome } from "../utils/grading";
import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";
import { SegmentedProgress } from "@/components/common/segmented-progress";
import { TrophyIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

import { PlayAgainButton } from "./play-again-button";
import { BookmarkToggle } from "@/features/core/components/bookmark-toggle";
import { CategoryIcon } from "@/features/core/components/category-icon";
import { ExplanationPanel } from "@/features/core/components/explanation-panel";
import { OptionRow } from "@/features/core/components/option-row";
import { QuestionBody } from "@/features/core/components/question-body";
import { QuestionHeader } from "@/features/core/components/question-header";
import { ReportQuestion } from "@/features/core/components/report-question";

const OUTCOME = {
  correct: { label: "Correct", variant: "success" },
  wrong: { label: "Wrong", variant: "destructive" },
  timed_out: { label: "Timed out", variant: "accent" },
  skipped: { label: "Skipped", variant: "outline" },
} as const;

function formatDuration(ms: number) {
  const s = Math.round(ms / 1000);

  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

function headline(accuracy: number) {
  if (accuracy === 100) return "Flawless!";
  if (accuracy >= 80) return "Great run!";
  if (accuracy >= 50) return "Good progress.";

  return "Keep practicing.";
}

export function ResultsView({ results }: { results: AttemptResults }) {
  const accuracy = results.total ? Math.round((results.correct / results.total) * 100) : 0;
  const toReview = results.items.filter((i) => i.outcome !== "correct").length;
  // Wrong answers and timeouts are flagged for review; skipped questions aren't.
  const missed = results.items.filter(
    (i) => i.outcome === "wrong" || i.outcome === "timed_out"
  ).length;
  const reviewingMistakes = results.reviewSource === "mistakes";

  return (
    <div className="flex flex-col gap-6">
      <PixelFrame title="game.over" tone="accent">
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <CategoryIcon icon={results.category.icon} color={results.category.color} size="lg" />
            <div className="flex flex-col gap-1">
              <p className="pixel-label text-muted-foreground text-xs">{results.category.name}</p>
              <h1 className="flex items-center gap-2 text-2xl md:text-3xl">
                <TrophyIcon className="pixelated size-6" aria-hidden="true" />
                {headline(accuracy)}
              </h1>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Score", `${results.score} / ${results.maxScore}`],
              ["Accuracy", `${accuracy}%`],
              ["Correct", `${results.correct} / ${results.total}`],
              ["Time", formatDuration(results.durationMs)],
            ].map(([label, value]) => (
              <div key={label} className="border-border bg-background border-2 p-3">
                <dt className="pixel-label text-muted-foreground text-[10px]">{label}</dt>
                <dd className="pixel-label mt-1 text-lg tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>

          <SegmentedProgress
            label="Accuracy"
            value={results.correct}
            max={results.total}
            tone="success"
          />

          <div className="flex flex-wrap gap-2">
            {results.replay && <PlayAgainButton replay={results.replay} />}
            <Link href="/play" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Choose another category
            </Link>
          </div>

          {!results.isGuest && (missed > 0 || reviewingMistakes) && (
            <p className="border-accent bg-accent/10 border-2 border-dashed p-3 text-sm">
              {reviewingMistakes
                ? `Cleared ${results.correct} of ${results.total} from your review list. `
                : `${missed} question${missed === 1 ? "" : "s"} added to your review list. `}
              <Link href="/review" className="underline underline-offset-4">
                Review mistakes
              </Link>
            </p>
          )}

          {results.isGuest && (
            <p className="border-primary bg-primary/10 border-2 border-dashed p-3 text-sm">
              Playing as a guest: this result disappears in 24 hours.{" "}
              <Link href="/sign-up?next=/play" className="underline underline-offset-4">
                Create an account
              </Link>{" "}
              to keep your progress and review your mistakes.
            </p>
          )}
        </div>
      </PixelFrame>

      <section aria-labelledby="review-heading" className="flex flex-col gap-4">
        <h2 id="review-heading" className="text-xl">
          Review{" "}
          <span className="text-muted-foreground text-sm">
            {toReview ? `· ${toReview} to look at again` : "· nothing missed"}
          </span>
        </h2>
        {results.items.map((item) => (
          <ResultCard key={item.index} item={item} canSave={!results.isGuest} />
        ))}
      </section>
    </div>
  );
}

function ResultCard({ item, canSave }: { item: ResultItem; canSave: boolean }) {
  const outcome = OUTCOME[item.outcome];
  const multiple = item.question.type === "multiple";

  return (
    <PixelFrame
      title={`q.${String(item.index + 1).padStart(2, "0")}`}
      actions={
        <>
          {canSave && item.outcome !== "skipped" && (
            <ReportQuestion questionId={item.question.id} />
          )}
          {canSave && <BookmarkToggle questionId={item.question.id} />}
          <Badge variant={outcome.variant}>{outcome.label}</Badge>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <QuestionHeader
          type={item.question.type}
          difficulty={item.question.difficulty}
          tags={item.question.tags}
        />
        <QuestionBody prompt={item.question.prompt} code={item.question.code} />
        <ol className="flex flex-col gap-2" aria-label="Options">
          {item.question.options.map((option, i) => (
            <OptionRow
              key={option.id}
              index={i}
              text={option.text}
              state={optionOutcome(option.id, item.correctOptionIds, item.selected)}
              missedLabel={multiple ? "missed" : "answer"}
            />
          ))}
        </ol>
        <ExplanationPanel explanation={item.explanation} references={item.references} />
      </div>
    </PixelFrame>
  );
}
