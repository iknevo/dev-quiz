"use client";

import { TIME_LIMIT_S } from "../types/quiz.constants";
import { useEffect, useRef, useState } from "react";

import { SegmentedProgress } from "@/components/common/segmented-progress";

import { useSfx } from "@/hooks/use-sfx";

/**
 * A 30-block countdown from the server's `servedAt`. `offset` (server clock −
 * client clock) keeps it honest when the device clock is off. Ticks in the last
 * 5 seconds and calls `onExpire` once at zero.
 */
export function CountdownBar({
  servedAt,
  offset,
  running,
  onExpire,
}: {
  servedAt: number;
  offset: number;
  running: boolean;
  onExpire: () => void;
}) {
  const { play } = useSfx();
  const remainingAt = () => TIME_LIMIT_S * 1000 - (Date.now() + offset - servedAt);
  const [remaining, setRemaining] = useState(remainingAt);
  const expired = useRef(false);
  const lastTick = useRef<number | null>(null);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  });

  useEffect(() => {
    if (!running) return;

    const id = setInterval(() => {
      const left = TIME_LIMIT_S * 1000 - (Date.now() + offset - servedAt);
      const seconds = Math.ceil(left / 1000);

      setRemaining(left);

      if (seconds <= 5 && seconds > 0 && lastTick.current !== seconds) {
        lastTick.current = seconds;
        play("tick");
      }
      if (left <= 0 && !expired.current) {
        expired.current = true;
        onExpireRef.current();
      }
    }, 200);

    return () => clearInterval(id);
  }, [running, servedAt, offset, play]);

  const seconds = Math.max(0, Math.ceil(remaining / 1000));

  return (
    <div className="flex items-center gap-3">
      <SegmentedProgress
        label="Time left"
        value={seconds}
        max={TIME_LIMIT_S}
        tone={seconds <= 5 ? "wrong" : seconds <= 10 ? "warning" : "success"}
        className="flex-1"
      />
      <span
        className={`pixel-label w-10 text-right text-xs tabular-nums ${seconds <= 5 && running ? "text-destructive-strong animate-blink" : ""}`}
        aria-live={seconds <= 5 ? "assertive" : "off"}
      >
        {seconds}s
      </span>
    </div>
  );
}
