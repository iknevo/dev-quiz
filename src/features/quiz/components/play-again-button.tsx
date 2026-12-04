"use client";

import { useQuizMutations } from "../hooks/use-quiz";
import { QUIZ_SIZES, type QuizSize } from "../types/quiz.constants";
import { useRouter } from "next/navigation";

import { ReloadIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

import type { AttemptMode } from "@/features/core/types/attempt-doc.types";
import type { Difficulty } from "@/features/core/types/content.constants";

/**
 * Starts a fresh attempt with the same setup (new random questions). For a
 * review it starts another review, limited to the same category if it was.
 */
export function PlayAgainButton({
  mode,
  categorySlug,
  setup,
}: {
  mode: AttemptMode;
  categorySlug: string;
  setup: { difficulty: Difficulty | null; timed: boolean; count: number };
}) {
  const router = useRouter();
  const { start, startReview } = useQuizMutations();
  const pending = start.isPending || startReview.isPending;
  // A short quiz (few questions available) asked for one of the standard sizes.
  const count: QuizSize = QUIZ_SIZES.find((n) => n >= setup.count) ?? 20;

  const onClick = async () => {
    try {
      const { attemptId } =
        mode === "review"
          ? await startReview.mutateAsync({ categorySlug: categorySlug || null, count })
          : await start.mutateAsync({
              categorySlug,
              count,
              difficulty: setup.difficulty,
              timed: setup.timed,
            });

      router.push(`/quiz/${attemptId}`);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Couldn't start a new quiz",
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  return (
    <Button size="lg" onClick={onClick} disabled={pending}>
      <ReloadIcon />
      {mode === "review" ? "Review again" : "Play again"}
    </Button>
  );
}
