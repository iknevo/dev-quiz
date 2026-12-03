import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthLayout } from "@/features/auth/components/auth-layout";
import { EmailSent } from "@/features/auth/components/email-sent";
import { isEmailKind } from "@/features/auth/types/email-kind";
import { safeRedirect } from "@/features/auth/utils/safe-redirect";

export const metadata: Metadata = { title: "Check your inbox" };

export default async function CheckEmailPage({ searchParams }: PageProps<"/check-email">) {
  const params = await searchParams;
  const kind = isEmailKind(params.type) ? params.type : "verify";
  const email = typeof params.email === "string" ? params.email.trim() : "";
  const next = safeRedirect(typeof params.next === "string" ? params.next : null);

  if (!email.includes("@")) redirect("/sign-in");

  return (
    <AuthLayout
      title="Check your inbox"
      subtitle="Your link is on its way. Follow it from this device to continue."
    >
      <EmailSent kind={kind} email={email} next={next} />
    </AuthLayout>
  );
}
