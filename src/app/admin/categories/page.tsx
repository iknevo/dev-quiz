import type { Metadata } from "next";

import { CategoriesManager } from "@/features/admin/components/categories-manager";
import { protect } from "@/features/auth/utils/session";
import { HydrateClient, prefetch, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Categories · Admin", robots: { index: false } };

export default async function CategoriesPage() {
  await protect({ role: "admin", returnTo: "/admin/categories" });

  prefetch(trpc.admin.categories.list.queryOptions());
  prefetch(trpc.admin.tracks.list.queryOptions());

  return (
    <HydrateClient>
      <CategoriesManager />
    </HydrateClient>
  );
}
