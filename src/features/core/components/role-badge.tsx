import { type Role, toRole } from "../types/user.types";

import { Badge } from "@/components/ui/badge";

const VARIANTS = { user: "secondary", contributor: "default", admin: "accent" } as const;

/** A user's role as a badge. Unknown or missing roles read as a player. */
export function RoleBadge({ role }: { role: Role | string | null | undefined }) {
  const value = toRole(role);

  return <Badge variant={VARIANTS[value]}>{value}</Badge>;
}
