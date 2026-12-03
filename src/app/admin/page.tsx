import type { Metadata } from "next";
import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";
import { buttonVariants } from "@/components/ui/button";

import { AdminPageHeader } from "@/features/admin/components/admin-page-header";
import { protect } from "@/features/auth/utils/session";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminDashboardPage() {
  const { user } = await protect({ role: "admin", returnTo: "/admin" });

  return (
    <>
      <AdminPageHeader title="Admin" description={`Welcome, ${user.name}.`} />
      <PixelFrame title="control room" tone="accent">
        <div className="flex flex-col gap-4">
          <p>Stats, users and the “questions to fix” list arrive in Phase 6.</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/questions/new" className={buttonVariants()}>
              New question
            </Link>
            <Link href="/admin/questions/import" className={buttonVariants({ variant: "outline" })}>
              Import JSON
            </Link>
          </div>
        </div>
      </PixelFrame>
    </>
  );
}
