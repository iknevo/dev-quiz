import type { Metadata } from "next";

import { PixelFrame } from "@/components/common/pixel-frame";

import { requireAdmin } from "@/features/auth/utils/session";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminDashboardRoute() {
  const { user } = await requireAdmin("/admin");

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-10">
      <h1 className="text-3xl">Admin</h1>
      <PixelFrame title="control room" tone="accent">
        <p>
          Welcome, {user.name}. Question and category management arrives in Phase 3, user management
          in Phase 6.
        </p>
      </PixelFrame>
    </main>
  );
}
