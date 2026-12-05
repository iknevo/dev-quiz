"use client";

import { useStartReview } from "../hooks/use-start-review";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { PixelFrame } from "@/components/common/pixel-frame";
import { SegmentedControl } from "@/components/common/segmented-control";
import { PlayIcon, TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

import { CategoryIcon } from "@/features/core/components/category-icon";
import { useToggleBookmark } from "@/features/core/hooks/use-bookmarks";
import type { SavedQuestion } from "@/features/core/server/bookmarks.service";
import { useNavigate } from "@/hooks/use-navigate";
import { useSfx } from "@/hooks/use-sfx";

const SIZES = ["5", "10", "20"] as const;

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

/** The saved-questions list, with a launcher for a quiz made of them. */
export function SavedQuestions({ saved }: { saved: SavedQuestion[] }) {
  const router = useRouter();
  const navigate = useNavigate();
  const { play } = useSfx();
  const startReview = useStartReview();
  const toggle = useToggleBookmark();
  const [size, setSize] = useState<(typeof SIZES)[number]>("10");
  const [removing, setRemoving] = useState<string | null>(null);

  const start = async () => {
    play("select");

    try {
      const { attemptId } = await startReview.mutateAsync({
        source: "bookmarks",
        count: Number(size) as 5 | 10 | 20,
      });

      navigate(`/quiz/${attemptId}`);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Couldn't start the quiz",
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  const remove = async (questionId: string) => {
    setRemoving(questionId);
    try {
      await toggle.mutateAsync({ questionId });
      router.refresh();
    } catch (error) {
      toast.add({
        type: "error",
        title: "Couldn't remove it",
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PixelFrame title="saved.queue" tone="accent">
        <div className="flex flex-col gap-5">
          <p className="text-lg">
            <span className="pixel-label text-2xl tabular-nums">{saved.length}</span> saved question
            {saved.length === 1 ? "" : "s"}. They stay here until you remove them.
          </p>
          <SegmentedControl
            legend="Questions per round"
            name="saved-size"
            value={size}
            onChange={setSize}
            options={SIZES.map((s) => ({ value: s, label: s }))}
          />
          <Button
            size="lg"
            className="self-start"
            disabled={startReview.isPending || startReview.isSuccess}
            onClick={start}
          >
            <PlayIcon />
            {startReview.isPending || startReview.isSuccess ? "Loading…" : "Practice saved"}
          </Button>
        </div>
      </PixelFrame>

      <PixelFrame title="saved.list">
        <ul className="flex flex-col gap-4">
          {saved.map((q) => (
            <li key={q.id} className="flex items-start gap-3">
              <CategoryIcon icon={q.category.icon} color={q.category.color} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="line-clamp-2 wrap-break-word">{q.prompt}</p>
                <p className="text-muted-foreground text-xs">
                  {q.category.name} · saved {dateFormat.format(q.savedAt)}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Remove from saved"
                disabled={removing !== null}
                onClick={() => remove(q.id)}
              >
                <TrashIcon />
              </Button>
            </li>
          ))}
        </ul>
      </PixelFrame>
    </div>
  );
}
