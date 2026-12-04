import type { Metadata } from "next";

import { TracksManager } from "@/features/admin/components/tracks-manager";
import { protect } from "@/features/auth/utils/session";
import { HydrateClient, prefetch, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Tracks · Admin", robots: { index: false } };

export default async function TracksPage() {
  await protect({ role: "admin", returnTo: "/admin/tracks" });

  prefetch(trpc.admin.tracks.list.queryOptions());

  return (
    <HydrateClient>
      <TracksManager />
    </HydrateClient>
  );
}
