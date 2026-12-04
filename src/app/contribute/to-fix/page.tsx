import type { Metadata } from "next";

import { PageHeader } from "@/components/common/page-header";

import { protect } from "@/features/auth/utils/session";
import { QuestionsToFix } from "@/features/core/components/questions-to-fix";
import { caller } from "@/services/trpc/server";

export const metadata: Metadata = {
  title: "Questions to fix · Contribute",
  robots: { index: false },
};

export default async function ToFixPage() {
  await protect({ role: "contributor", returnTo: "/contribute/to-fix" });
  const questions = await (await caller()).contribute.questionsToFix();

  return (
    <>
      <PageHeader
        title="Questions to fix"
        description="Players get these wrong most often. Check the answer key and the wording, then propose an edit."
      />
      <QuestionsToFix questions={questions} hrefFor={(id) => `/contribute/questions/${id}`} />
    </>
  );
}
