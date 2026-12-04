import type { Metadata } from "next";

import { protect } from "@/features/auth/utils/session";
import { QuestionBank } from "@/features/contribute/components/question-bank";
import {
  loadQuestionBrowseParams,
  toQuestionBrowseInput,
} from "@/features/contribute/utils/search-params";
import { HydrateClient, getQueryClient, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Question bank · Contribute", robots: { index: false } };

export default async function QuestionBankPage({
  searchParams,
}: PageProps<"/contribute/questions">) {
  await protect({ role: "contributor", returnTo: "/contribute/questions" });
  const params = await loadQuestionBrowseParams(searchParams);
  const queryClient = getQueryClient();

  await Promise.all([
    queryClient.prefetchQuery(trpc.contribute.categories.queryOptions()),
    queryClient.prefetchQuery(
      trpc.contribute.questions.list.queryOptions(toQuestionBrowseInput(params))
    ),
  ]);

  return (
    <HydrateClient>
      <QuestionBank />
    </HydrateClient>
  );
}
