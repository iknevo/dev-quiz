"use client";

import { useQuizMutations } from "../hooks/use-quiz";
import type { AttemptState, ItemResult, PlayItem } from "../types/attempt.types";
import { optionOutcome } from "../utils/grading";
import { cn } from "cn";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Kbd } from "@/components/common/kbd";
import { PixelFrame } from "@/components/common/pixel-frame";
import { SegmentedProgress } from "@/components/common/segmented-progress";
import { ArrowRightIcon, CloseIcon, FlagIcon } from "@/components/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

import { CountdownBar } from "./countdown-bar";
import { BookmarkToggle } from "@/features/core/components/bookmark-toggle";
import { CategoryIcon } from "@/features/core/components/category-icon";
import { ExplanationPanel } from "@/features/core/components/explanation-panel";
import { OptionRow, type OptionState } from "@/features/core/components/option-row";
import { QuestionBody } from "@/features/core/components/question-body";
import { QuestionHeader } from "@/features/core/components/question-header";
import { ReportQuestion } from "@/features/core/components/report-question";
import { useNavigate } from "@/hooks/use-navigate";
import { useSfx } from "@/hooks/use-sfx";

type Phase = "loading" | "answering" | "submitting" | "revealed" | "finishing";

const KEYS = "abcdef";

export function QuizRunner({ initial }: { initial: AttemptState }) {
  const navigate = useNavigate();
  const { play } = useSfx();
  const api = useQuizMutations();
  const [item, setItem] = useState<PlayItem | null>(initial.current);
  const [result, setResult] = useState<ItemResult | null>(initial.current?.result ?? null);
  const [phase, setPhase] = useState<Phase>(
    initial.current ? (initial.current.result ? "revealed" : "answering") : "loading"
  );
  const [selected, setSelected] = useState<string[]>([]);
  const [score, setScore] = useState(initial.score);
  const [answered, setAnswered] = useState(initial.answered);
  const [offset, setOffset] = useState(() => initial.serverNow - Date.now());
  const [quitOpen, setQuitOpen] = useState(false);

  const total = initial.total;
  const isLast = answered >= total;
  const question = item?.question;
  const multiple = question?.type === "multiple";
  const attemptId = initial.id;

  const fail = (title: string, error: unknown) =>
    toast.add({
      type: "error",
      title,
      description: error instanceof Error ? error.message : "Try again.",
    });

  const finish = async () => {
    setPhase("finishing");

    try {
      await api.finish.mutateAsync({ attemptId });
      play("finish");
      navigate(`/quiz/${attemptId}/results`);
    } catch (error) {
      setPhase("revealed");
      fail("Couldn't finish the quiz", error);
    }
  };

  const loadNext = async () => {
    setPhase("loading");

    try {
      const next = await api.next.mutateAsync({ attemptId });

      if (!next) {
        await finish();

        return;
      }
      setOffset(next.serverNow - Date.now());
      setItem(next);
      setResult(null);
      setSelected([]);
      setPhase("answering");
    } catch (error) {
      setPhase("revealed");
      fail("Couldn't load the next question", error);
    }
  };

  const submit = async (picks: string[]) => {
    if (!item || phase !== "answering") return;

    setPhase("submitting");

    try {
      const answer = await api.answer.mutateAsync({
        attemptId,
        index: item.index,
        selected: picks,
      });

      setResult(answer.result);
      setScore(answer.score);
      setAnswered((n) => n + 1);
      setPhase("revealed");
      play(answer.result.correct ? "correct" : "wrong");
    } catch (error) {
      setPhase("answering");
      fail("Couldn't submit your answer", error);
    }
  };

  const toggle = (id: string) => {
    if (phase !== "answering") return;

    play("click");
    setSelected((prev) =>
      multiple ? (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]) : [id]
    );
  };

  const advance = () => {
    if (phase !== "revealed") return;
    if (isLast) void finish();
    else void loadNext();
  };

  // A new question takes focus (the Next button that had it is gone), so screen
  // readers announce it and Tab continues from its options.
  const questionRef = useRef<HTMLDivElement>(null);
  const shownIndex = useRef(item?.index);

  useEffect(() => {
    if (!item || shownIndex.current === item.index) return;
    shownIndex.current = item.index;
    questionRef.current?.focus();
  }, [item]);

  // Once an answer is revealed, Next (or See results) takes focus. autoFocus can't do
  // this: React reuses the Submit button's element, so nothing new mounts.
  const advanceRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (phase === "revealed") advanceRef.current?.focus();
  }, [phase]);

  // Keyboard: 1–6 or A–F pick, Enter submits / continues.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (quitOpen || event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;

      if (target?.closest("input, textarea, select, [role=dialog]")) return;

      const key = event.key.toLowerCase();
      const index = /^[1-6]$/.test(key) ? Number(key) - 1 : KEYS.indexOf(key);

      if (index >= 0 && question && index < question.options.length) {
        event.preventDefault();
        toggle(question.options[index].id);
      } else if (key === "enter") {
        // Let a focused button handle its own Enter.
        if (target?.closest("button, a")) return;
        event.preventDefault();
        if (phase === "answering" && selected.length > 0) void submit(selected);
        else advance();
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  });

  const stateFor = (id: string): OptionState => {
    if (!result) return selected.includes(id) ? "selected" : "idle";

    const outcome = optionOutcome(id, result.correctOptionIds, result.selected);

    return outcome === "neutral" ? "neutral" : outcome;
  };

  const verdict = result
    ? result.timedOut
      ? { tone: "warning", text: "Time's up!" }
      : result.correct
        ? { tone: "success", text: `Correct! +${question?.points ?? 0}` }
        : { tone: "destructive", text: "Not quite." }
    : null;

  return (
    <div className="flex flex-col gap-5">
      {/* HUD */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <CategoryIcon icon={initial.category.icon} color={initial.category.color} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="pixel-label truncate text-sm">{initial.category.name}</span>
            <span className="text-muted-foreground text-sm">
              Question {Math.min((item?.index ?? 0) + 1, total)} of {total}
            </span>
          </div>
          <div className="text-right">
            <span className="pixel-label text-muted-foreground block text-[10px]">Score</span>
            <span className="pixel-label text-lg tabular-nums" aria-live="polite">
              {score}
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Quit quiz"
            onClick={() => setQuitOpen(true)}
          >
            <CloseIcon />
          </Button>
        </div>
        <SegmentedProgress label="Questions answered" value={answered} max={total} />
        {initial.timed && item && (
          <CountdownBar
            key={item.index}
            servedAt={item.servedAt}
            offset={offset}
            running={phase === "answering"}
            onExpire={() => void submit([])}
          />
        )}
      </div>

      {!question ? (
        <PixelFrame title="loading">
          <p className="pixel-label animate-blink py-10 text-center text-sm">Loading…</p>
        </PixelFrame>
      ) : (
        <PixelFrame
          title={`q.${String(item.index + 1).padStart(2, "0")}`}
          actions={
            !initial.isGuest && (
              <>
                {result && <ReportQuestion questionId={question.id} />}
                <BookmarkToggle questionId={question.id} />
              </>
            )
          }
        >
          <div
            ref={questionRef}
            tabIndex={-1}
            aria-label={`Question ${item.index + 1} of ${total}`}
            className="flex flex-col gap-4 outline-none"
          >
            <QuestionHeader type={question.type} difficulty={question.difficulty} />
            <QuestionBody prompt={question.prompt} code={question.code} />

            <div
              role={multiple ? "group" : "radiogroup"}
              aria-label={multiple ? "Pick all that apply" : "Pick one"}
              className="flex flex-col gap-2"
            >
              {question.options.map((option, i) => (
                <OptionRow
                  key={option.id}
                  index={i}
                  text={option.text}
                  state={stateFor(option.id)}
                  missedLabel={multiple ? "missed" : "answer"}
                  role={multiple ? "checkbox" : "radio"}
                  disabled={phase !== "answering"}
                  onToggle={() => toggle(option.id)}
                  as="div"
                />
              ))}
            </div>

            {result && verdict && (
              <div className="animate-pop flex flex-col gap-3" role="status">
                <p
                  className={cn(
                    "pixel-label border-2 px-3 py-2 text-sm",
                    verdict.tone === "success" && "border-success text-success-strong",
                    verdict.tone === "destructive" && "border-destructive text-destructive-strong",
                    verdict.tone === "warning" && "border-warning text-warning"
                  )}
                >
                  {verdict.text}
                </p>
                <ExplanationPanel explanation={result.explanation} references={result.references} />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-muted-foreground hidden items-center gap-2 text-xs sm:flex">
                <Kbd>1</Kbd>–<Kbd>{question.options.length}</Kbd> pick · <Kbd>Enter</Kbd>{" "}
                {phase === "revealed" ? "continue" : "submit"}
              </p>
              {phase === "revealed" || phase === "finishing" ? (
                <Button
                  ref={advanceRef}
                  size="lg"
                  onClick={advance}
                  disabled={phase === "finishing"}
                >
                  {isLast ? (
                    <>
                      <FlagIcon />
                      See results
                    </>
                  ) : (
                    <>
                      Next
                      <ArrowRightIcon />
                    </>
                  )}
                </Button>
              ) : (
                <Button
                  size="lg"
                  onClick={() => void submit(selected)}
                  disabled={selected.length === 0 || phase !== "answering"}
                >
                  {phase === "submitting" ? "Checking…" : "Submit"}
                </Button>
              )}
            </div>
          </div>
        </PixelFrame>
      )}

      <Dialog open={quitOpen} onOpenChange={setQuitOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quit quiz?</DialogTitle>
            <DialogDescription>
              You&apos;ll see results for the {answered} question{answered === 1 ? "" : "s"} you
              answered. The rest count as skipped.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Keep playing</DialogClose>
            {answered === 0 ? (
              <Link href="/play" className={buttonVariants({ variant: "destructive" })}>
                Quit
              </Link>
            ) : (
              <Button
                variant="destructive"
                onClick={() => {
                  setQuitOpen(false);
                  void finish();
                }}
              >
                Quit and see results
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
