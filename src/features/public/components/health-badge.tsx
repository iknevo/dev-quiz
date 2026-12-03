"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { useTRPC } from "@/services/trpc/client";

export function HealthBadge() {
  const trpc = useTRPC();
  const { data, isPending, isError } = useQuery(
    trpc.health.ping.queryOptions(),
  );

  if (isPending) return <Badge variant="outline">DB: checking…</Badge>;
  if (isError) return <Badge variant="destructive">DB: offline</Badge>;
  return <Badge>DB: online · {data.dbLatencyMs}ms</Badge>;
}
