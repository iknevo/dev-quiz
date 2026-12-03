import { type Difficulty, POINTS } from "../types/content.constants";

import { Badge } from "@/components/ui/badge";

const VARIANT = { easy: "success", medium: "accent", hard: "destructive" } as const;

export function DifficultyBadge({
  difficulty,
  points = false,
}: {
  difficulty: Difficulty;
  points?: boolean;
}) {
  return (
    <Badge variant={VARIANT[difficulty]}>
      {difficulty}
      {points && ` · ${POINTS[difficulty]}pt`}
    </Badge>
  );
}
