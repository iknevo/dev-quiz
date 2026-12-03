import type { Metadata } from "next";

import { ImportWizard } from "@/features/admin/components/import-wizard";
import { protect } from "@/features/auth/utils/session";

export const metadata: Metadata = { title: "Import · Admin", robots: { index: false } };

export default async function ImportPage() {
  await protect({ role: "admin", returnTo: "/admin/questions/import" });

  return <ImportWizard />;
}
