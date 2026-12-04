import type { Metadata } from "next";

import { PageHeader } from "@/components/common/page-header";

import { protect } from "@/features/auth/utils/session";
import { ContributorImport } from "@/features/contribute/components/contributor-import";
import { ImportFormatGuide } from "@/features/contribute/components/import-format-guide";
import { HydrateClient, prefetch, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Import · Contribute", robots: { index: false } };

export default async function ContributeImportPage() {
  await protect({ role: "contributor", returnTo: "/contribute/import" });

  prefetch(trpc.contribute.categories.queryOptions());

  return (
    <HydrateClient>
      <PageHeader
        title="Import questions"
        description="Upload a JSON file. Every valid row is checked by an admin before it goes live."
      />
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_minmax(0,28rem)]">
        <div className="flex min-w-0 flex-col gap-4">
          <ContributorImport />
        </div>
        <ImportFormatGuide />
      </div>
    </HydrateClient>
  );
}
