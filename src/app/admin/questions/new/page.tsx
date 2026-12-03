import type { Metadata } from "next";

import { AdminPageHeader } from "@/features/admin/components/admin-page-header";
import { QuestionForm } from "@/features/admin/components/question-form";
import { protect } from "@/features/auth/utils/session";
import { HydrateClient, prefetch, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "New question · Admin", robots: { index: false } };

export default async function NewQuestionPage() {
  await protect({ role: "admin", returnTo: "/admin/questions/new" });

  prefetch(trpc.admin.categories.list.queryOptions());

  return (
    <HydrateClient>
      <AdminPageHeader title="New question" description="Write it, check the preview, save." />
      <QuestionForm />
    </HydrateClient>
  );
}
