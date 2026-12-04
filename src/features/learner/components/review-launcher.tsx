"use client";

import { useStartReview } from "../hooks/use-start-review";
import { useState } from "react";

import { PixelFrame } from "@/components/common/pixel-frame";
import { SegmentedControl } from "@/components/common/segmented-control";
import { TargetIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

import { CategoryIcon } from "@/features/core/components/category-icon";
import type { ReviewSummary } from "@/features/core/server/player-stats.service";
import { useNavigate } from "@/hooks/use-navigate";
import { useSfx } from "@/hooks/use-sfx";

const SIZES = ["5", "10", "20"] as const;

export function ReviewLauncher({ summary }: { summary: ReviewSummary }) {
  const navigate = useNavigate();
  const { play } = useSfx();
  const startReview = useStartReview();
  const [size, setSize] = useState<(typeof SIZES)[number]>("10");
  const [starting, setStarting] = useState<string | null>(null);

  const start = async (categorySlug: string | null) => {
    play("select");
    setStarting(categorySlug ?? "all");

    try {
      const { attemptId } = await startReview.mutateAsync({
        categorySlug,
        count: Number(size) as 5 | 10 | 20,
      });

      navigate(`/quiz/${attemptId}`);
    } catch (error) {
      setStarting(null);
      toast.add({
        type: "error",
        title: "Couldn't start the review",
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PixelFrame title="review.queue" tone="accent">
        <div className="flex flex-col gap-5">
          <p className="text-lg">
            <span className="pixel-label text-2xl tabular-nums">{summary.total}</span> question
            {summary.total === 1 ? "" : "s"} to review. Answer one right and it leaves the list.
          </p>
          <SegmentedControl
            legend="Questions per round"
            name="review-size"
            value={size}
            onChange={setSize}
            options={SIZES.map((s) => ({ value: s, label: s }))}
          />
          <Button
            size="lg"
            className="self-start"
            disabled={starting !== null}
            onClick={() => start(null)}
          >
            <TargetIcon />
            {starting === "all" ? "Loading…" : "Review all"}
          </Button>
        </div>
      </PixelFrame>

      <PixelFrame title="by category">
        <ul className="flex flex-col gap-3">
          {summary.categories.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3">
              <CategoryIcon icon={c.icon} color={c.color} />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="pixel-label text-sm">{c.name}</span>
                <span className="text-muted-foreground text-sm">{c.toReview} to review</span>
              </div>
              <Button
                variant="outline"
                disabled={starting !== null}
                onClick={() => start(c.slug)}
                aria-label={`Review ${c.name}`}
              >
                {starting === c.slug ? "Loading…" : "Review"}
              </Button>
            </li>
          ))}
        </ul>
      </PixelFrame>
    </div>
  );
}
