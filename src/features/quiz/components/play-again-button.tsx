"use client";

import { useQuizMutations } from "../hooks/use-quiz";
import type { QuizReplay } from "../types/attempt.types";

import { ReloadIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

import { useNavigate } from "@/hooks/use-navigate";

/**
 * Starts a fresh attempt with the same setup (new random questions): the same
 * category or mix, tag, difficulty and timer, or another review of the same kind.
 */
export function PlayAgainButton({ replay }: { replay: QuizReplay }) {
  const navigate = useNavigate();
  const { start, startReview } = useQuizMutations();
  const pending = start.isPending || startReview.isPending;

  const onClick = async () => {
    try {
      const { attemptId } =
        replay.kind === "review"
          ? await startReview.mutateAsync(replay.input)
          : await start.mutateAsync(replay.input);

      navigate(`/quiz/${attemptId}`);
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
      {replay.kind === "review" ? "Review again" : "Play again"}
    </Button>
  );
}
