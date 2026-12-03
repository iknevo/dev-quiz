import type { Metadata } from "next";

import { QuestionsTable } from "@/features/admin/components/questions-table";
import {
  loadQuestionSearchParams,
  toQuestionListInput,
} from "@/features/admin/utils/question-search-params";
import { protect } from "@/features/auth/utils/session";
import { HydrateClient, getQueryClient, prefetch, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Questions · Admin", robots: { index: false } };

export default async function QuestionsPage({ searchParams }: PageProps<"/admin/questions">) {
  await protect({ role: "admin", returnTo: "/admin/questions" });

  const params = await loadQuestionSearchParams(searchParams);

  const queryClient = getQueryClient();

  prefetch(trpc.admin.categories.list.queryOptions());
  // The table reads these with useQuery (to keep old rows while filters change), so they
  // must be in the HTML: streaming them in would make the first render differ from the server's.
  await Promise.all([
    queryClient.prefetchQuery(trpc.admin.questions.tags.queryOptions()),
    queryClient.prefetchQuery(trpc.admin.questions.list.queryOptions(toQuestionListInput(params))),
  ]);

  return (
    <HydrateClient>
      <QuestionsTable />
    </HydrateClient>
  );
}
