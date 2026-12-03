import { cn } from "cn";

const TONES = {
  primary: "bg-primary",
  success: "bg-success",
  wrong: "bg-destructive",
  warning: "bg-warning",
} as const;

type SegmentedProgressProps = {
  value: number;
  max: number;
  /** Number of blocks. Defaults to `max`, capped at 30. */
  segments?: number;
  tone?: keyof typeof TONES;
  label: string;
  className?: string;
};

/** An HP-bar style meter made of discrete blocks. */
export function SegmentedProgress({
  value,
  max,
  segments,
  tone = "primary",
  label,
  className,
}: SegmentedProgressProps) {
  const count = Math.max(1, Math.min(segments ?? max, 30));
  const clamped = Math.min(Math.max(value, 0), max);
  const filled = max === 0 ? 0 : Math.round((clamped / max) * count);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clamped}
      className={cn("border-border bg-muted flex h-5 w-full gap-0.5 border-2 p-0.5", className)}
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={cn("h-full flex-1", i < filled ? TONES[tone] : "bg-transparent")}
        />
      ))}
    </div>
  );
}
