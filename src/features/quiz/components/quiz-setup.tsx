"use client";

import { useQuizMutations } from "../hooks/use-quiz";
import { QUIZ_SIZES, type QuizSize, TIME_LIMIT_S } from "../types/quiz.constants";
import { useState } from "react";

import { PixelFrame } from "@/components/common/pixel-frame";
import { SegmentedControl } from "@/components/common/segmented-control";
import { ClockIcon, PlayIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";

import { CategoryIcon } from "@/features/core/components/category-icon";
import { DIFFICULTIES, type Difficulty } from "@/features/core/types/content.constants";
import type { PlayableCategory, PlayableCounts, Track } from "@/features/core/types/content.types";
import { useNavigate } from "@/hooks/use-navigate";
import { useSfx } from "@/hooks/use-sfx";

type Level = Difficulty | "any";

const ANY_TOPIC = "__any__";

/**
 * The quiz setup screen: one category, or a mixed quiz over one track's
 * categories (pass `track` and no `category`). `initialTag` preselects a
 * topic, as the profile's "practice" links do.
 */
export function QuizSetup({
  category,
  track = null,
  counts,
  initialTag = null,
}: {
  category: PlayableCategory | null;
  track?: Track | null;
  counts: PlayableCounts;
  initialTag?: string | null;
}) {
  const navigate = useNavigate();
  const { play } = useSfx();
  const { start } = useQuizMutations();
  const [level, setLevel] = useState<Level>("any");
  const [count, setCount] = useState<QuizSize>(10);
  const [timed, setTimed] = useState(false);
  const [tag, setTag] = useState<string | null>(() =>
    counts.tags.some((t) => t.tag === initialTag) ? initialTag : null
  );

  const tagCount = tag ? (counts.tags.find((t) => t.tag === tag)?.count ?? 0) : null;
  const levelCount = level === "any" ? counts.questionCount : counts.byDifficulty[level];
  // With both a topic and a level picked this is an upper bound.
  const available = tagCount === null ? levelCount : Math.min(levelCount, tagCount);
  const actual = Math.min(count, available);
  const topicItems = [
    { value: ANY_TOPIC, label: "Any topic" },
    ...counts.tags.map((t) => ({ value: t.tag, label: `#${t.tag} · ${t.count}` })),
  ];

  const onStart = async () => {
    play("select");

    try {
      const { attemptId } = await start.mutateAsync({
        categorySlug: category?.slug ?? null,
        trackSlug: category ? null : (track?.slug ?? null),
        count,
        difficulty: level === "any" ? null : level,
        tag,
        timed,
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

  return (
    <PixelFrame title="game.setup" tone="primary">
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <CategoryIcon
            icon={category?.icon ?? track?.icon ?? "grid"}
            color={category?.color ?? track?.color ?? "sw-5"}
            size="lg"
          />
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl md:text-3xl">
              {category?.name ?? `Mixed · ${track?.name ?? "all"}`}
            </h1>
            <p className="text-muted-foreground">
              {category
                ? category.description
                : `Questions from every ${track?.name ?? ""} category, shuffled.`}
            </p>
          </div>
        </div>

        <SegmentedControl<Level>
          legend="Difficulty"
          name="level"
          value={level}
          onChange={setLevel}
          options={[
            { value: "any", label: "Any", hint: `${counts.questionCount}` },
            ...DIFFICULTIES.map((d) => ({
              value: d,
              label: d,
              hint: `${counts.byDifficulty[d]}`,
              disabled: counts.byDifficulty[d] === 0,
            })),
          ]}
        />

        {counts.tags.length > 0 && (
          <Field>
            <FieldLabel htmlFor="quiz-topic" className="pixel-label text-xs">
              Topic
            </FieldLabel>
            <Select
              items={topicItems}
              value={tag ?? ANY_TOPIC}
              onValueChange={(next) => setTag(next === ANY_TOPIC || next == null ? null : next)}
            >
              <SelectTrigger id="quiz-topic" className="w-full sm:w-72">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {topicItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}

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
              ? "No questions match this setup yet."
              : actual < count
                ? `At most ${actual} question${actual === 1 ? "" : "s"} match, so the quiz will be shorter.`
                : `${actual} questions, an explanation after each one.`}
          </p>
        </div>
      </div>
    </PixelFrame>
  );
}
