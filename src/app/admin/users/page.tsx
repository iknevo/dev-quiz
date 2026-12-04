import type { Metadata } from "next";

import { UsersTable } from "@/features/admin/components/users-table";
import { loadUserSearchParams, toUserListInput } from "@/features/admin/utils/user-search-params";
import { protect } from "@/features/auth/utils/session";
import { HydrateClient, getQueryClient, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Users · Admin", robots: { index: false } };

export default async function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  const { user } = await protect({ role: "admin", returnTo: "/admin/users" });
  const params = await loadUserSearchParams(searchParams);

  // The table reads this with useQuery, so it must be in the HTML (no streaming) to hydrate cleanly.
  await getQueryClient().prefetchQuery(trpc.admin.users.list.queryOptions(toUserListInput(params)));

  return (
    <HydrateClient>
      <UsersTable currentUserId={user.id} />
    </HydrateClient>
  );
}
