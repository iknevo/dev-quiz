import type { Metadata } from "next";
import Link from "next/link";

import { enabledSocialProviders } from "@/lib/auth";

import { AuthDivider, AuthLayout } from "@/features/auth/components/auth-layout";
import { OAuthButtons } from "@/features/auth/components/oauth-buttons";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { safeRedirect } from "@/features/auth/utils/safe-redirect";
import { protect } from "@/features/auth/utils/session";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const params = await searchParams;
  const next = safeRedirect(typeof params.next === "string" ? params.next : null);

  await protect({ guestOnly: true, returnTo: next });

  return (
    <AuthLayout
      title="Create account"
      subtitle="Save your progress and review your mistakes."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/sign-in" className="text-foreground underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      <OAuthButtons providers={enabledSocialProviders} next={next} />
      {(enabledSocialProviders.github || enabledSocialProviders.google) && <AuthDivider />}
      <SignUpForm next={next} />
    </AuthLayout>
  );
}
