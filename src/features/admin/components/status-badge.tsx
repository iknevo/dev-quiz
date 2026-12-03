import { Badge } from "@/components/ui/badge";

import type { QuestionStatus } from "@/features/core/types/content.constants";

const VARIANT = { published: "success", draft: "secondary", archived: "outline" } as const;

export function StatusBadge({ status }: { status: QuestionStatus }) {
  return <Badge variant={VARIANT[status]}>{status}</Badge>;
}
