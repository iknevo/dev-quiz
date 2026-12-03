import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

import { AuthLayout } from "@/features/auth/components/auth-layout";
import { FormAlert } from "@/features/auth/components/form-alert";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

export const metadata: Metadata = { title: "Reset password" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : null;
  const invalid = !token || typeof params.error === "string";

  return (
    <AuthLayout title="Reset password" subtitle="Choose a new password for your account.">
      {invalid ? (
        <>
          <FormAlert tone="error" message="That reset link is invalid or has expired." />
          <Link href="/forgot-password" className={buttonVariants()}>
            Request a new link
          </Link>
        </>
      ) : (
        <ResetPasswordForm token={token} />
      )}
    </AuthLayout>
  );
}
