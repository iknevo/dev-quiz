"use client";

import { useQuizMutations } from "../hooks/use-quiz";
import { QUIZ_SIZES, type QuizSize, TIME_LIMIT_S } from "../types/quiz.constants";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { PixelFrame } from "@/components/common/pixel-frame";
import { SegmentedControl } from "@/components/common/segmented-control";
import { ClockIcon, PlayIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";

import { CategoryIcon } from "@/features/core/components/category-icon";
import { DIFFICULTIES, type Difficulty } from "@/features/core/types/content.constants";
import type { PlayableCategory } from "@/features/core/types/content.types";
import { useSfx } from "@/hooks/use-sfx";

type Level = Difficulty | "any";

export function QuizSetup({ category }: { category: PlayableCategory }) {
  const router = useRouter();
  const { play } = useSfx();
  const { start } = useQuizMutations();
  const [level, setLevel] = useState<Level>("any");
  const [count, setCount] = useState<QuizSize>(10);
  const [timed, setTimed] = useState(false);

  const available = level === "any" ? category.questionCount : category.byDifficulty[level];
  const actual = Math.min(count, available);

  const onStart = async () => {
    play("select");

    try {
      const { attemptId } = await start.mutateAsync({
        categorySlug: category.slug,
        count,
        difficulty: level === "any" ? null : level,
        timed,
      });

      router.push(`/quiz/${attemptId}`);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Couldn't start the quiz",
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  return (
    <PixelFrame title="game.setup" tone="primary">
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <CategoryIcon icon={category.icon} color={category.color} size="lg" />
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl md:text-3xl">{category.name}</h1>
            {category.description && (
              <p className="text-muted-foreground">{category.description}</p>
            )}
          </div>
        </div>

        <SegmentedControl<Level>
          legend="Difficulty"
          name="level"
          value={level}
          onChange={setLevel}
          options={[
            { value: "any", label: `Any · ${category.questionCount}` },
            ...DIFFICULTIES.map((d) => ({
              value: d,
              label: `${d} · ${category.byDifficulty[d]}`,
              disabled: category.byDifficulty[d] === 0,
            })),
          ]}
        />

        <SegmentedControl<`${QuizSize}`>
          legend="Questions"
          name="count"
          value={`${count}`}
          onChange={(value) => setCount(Number(value) as QuizSize)}
          options={QUIZ_SIZES.map((n) => ({ value: `${n}`, label: `${n}` }))}
        />

        <label className="flex items-center gap-3">
          <Switch checked={timed} onCheckedChange={setTimed} />
          <ClockIcon className="pixelated size-6" aria-hidden="true" />
          <span>
            Timed mode{" "}
            <span className="text-muted-foreground">({TIME_LIMIT_S} s per question)</span>
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-4">
          <Button size="lg" onClick={onStart} disabled={start.isPending || available === 0}>
            <PlayIcon />
            {start.isPending ? "Loading…" : "Start"}
          </Button>
          <p className="text-muted-foreground text-sm" aria-live="polite">
            {available === 0
              ? "No questions at this level yet."
              : actual < count
                ? `Only ${actual} question${actual === 1 ? "" : "s"} at this level, so the quiz will be shorter.`
                : `${actual} questions, an explanation after each one.`}
          </p>
        </div>
      </div>
    </PixelFrame>
  );
}
