import type { Difficulty, QuestionType } from "../types/content.constants";

import { Badge } from "@/components/ui/badge";

import { DifficultyBadge } from "./difficulty-badge";

export const TYPE_LABEL: Record<QuestionType, string> = {
  single: "Pick one",
  multiple: "Pick all that apply",
  true_false: "True or false",
};

export function QuestionHeader({
  type,
  difficulty,
  tags = [],
}: {
  type: QuestionType;
  difficulty: Difficulty;
  tags?: string[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <DifficultyBadge difficulty={difficulty} points />
      <Badge variant="outline">{TYPE_LABEL[type]}</Badge>
      {tags.map((tag) => (
        <Badge key={tag} variant="secondary">
          #{tag}
        </Badge>
      ))}
    </div>
  );
}
