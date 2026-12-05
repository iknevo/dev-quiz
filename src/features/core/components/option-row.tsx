import { cn } from "cn";
import type * as React from "react";

import { CheckIcon, CloseIcon } from "@/components/icons";

/**
 * - idle / selected: before answering
 * - correct: a right option the player picked (or, in previews, just a right option)
 * - wrong: an option the player picked that isn't right
 * - missed: a right option the player didn't pick
 * - neutral: anything else once revealed
 */
export type OptionState = "idle" | "selected" | "correct" | "wrong" | "missed" | "neutral";

const ROW: Record<OptionState, string> = {
  idle: "border-border bg-background",
  selected: "border-primary bg-primary/15",
  correct: "border-success bg-success/15",
  wrong: "border-destructive-strong bg-destructive/15 animate-shake",
  missed: "border-success border-dashed bg-background",
  neutral: "border-border bg-background opacity-70",
};

const KEY: Record<OptionState, string> = {
  idle: "border-border bg-muted",
  selected: "border-primary bg-primary text-primary-foreground",
  correct: "border-success bg-success text-success-foreground",
  wrong: "border-destructive bg-destructive text-destructive-foreground",
  missed: "border-success bg-muted",
  neutral: "border-border bg-muted",
};

type OptionRowProps = {
  index: number;
  text: string;
  state: OptionState;
  /** Shown on a `missed` row: "missed" for multi-answer questions, "answer" otherwise. */
  missedLabel?: string;
  /** Makes the row a toggle (radio for one pick, checkbox for many). Omit for static rows. */
  onToggle?: () => void;
  role?: "radio" | "checkbox";
  disabled?: boolean;
  /**
   * The row's wrapper. "li" inside a real <ol>/<ul>; "div" inside a
   * role="radiogroup"/"group" container, where list items would be invalid.
   */
  as?: "li" | "div";
};

export function OptionRow({
  index,
  text,
  state,
  missedLabel = "answer",
  onToggle,
  role,
  disabled,
  as: Wrapper = "li",
}: OptionRowProps) {
  const letter = String.fromCharCode(65 + index);
  const content: React.ReactNode = (
    <>
      <span
        className={cn(
          "pixel-label flex size-7 shrink-0 items-center justify-center border-2 text-xs",
          KEY[state]
        )}
      >
        {letter}
      </span>
      <span className="flex-1 text-left wrap-break-word">
        {text || <span className="text-muted-foreground italic">Empty option</span>}
      </span>
      {state === "correct" && (
        <>
          <CheckIcon className="text-success-strong pixelated size-6 shrink-0" aria-hidden="true" />
          <span className="sr-only">Correct answer</span>
        </>
      )}
      {state === "wrong" && (
        <>
          <CloseIcon
            className="text-destructive-strong pixelated size-6 shrink-0"
            aria-hidden="true"
          />
          <span className="sr-only">Wrong answer</span>
        </>
      )}
      {state === "missed" && (
        <span className="pixel-label text-success-strong shrink-0 text-[10px]">
          {missedLabel}
          <span className="sr-only"> (correct answer)</span>
        </span>
      )}
    </>
  );
  const className = cn("flex w-full items-center gap-3 border-2 px-3 py-2", ROW[state]);

  if (!onToggle) {
    return <Wrapper className={className}>{content}</Wrapper>;
  }

  return (
    <Wrapper>
      <button
        type="button"
        role={role}
        aria-checked={state === "selected"}
        disabled={disabled}
        onClick={onToggle}
        className={cn(
          className,
          "focus-visible:outline-ring cursor-pointer outline-offset-2 focus-visible:outline-2 disabled:cursor-default",
          state === "idle" && "hover:bg-muted"
        )}
      >
        {content}
      </button>
    </Wrapper>
  );
}
