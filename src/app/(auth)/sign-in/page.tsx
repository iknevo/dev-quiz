import type { Metadata } from "next";
import Link from "next/link";

import { enabledSocialProviders } from "@/lib/auth";

import { AuthDivider, AuthLayout } from "@/features/auth/components/auth-layout";
import { FormAlert } from "@/features/auth/components/form-alert";
import { OAuthButtons } from "@/features/auth/components/oauth-buttons";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { redirectErrorMessage } from "@/features/auth/utils/auth-errors";
import { safeRedirect } from "@/features/auth/utils/safe-redirect";
import { protect } from "@/features/auth/utils/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const params = await searchParams;
  const next = safeRedirect(typeof params.next === "string" ? params.next : null);
  const error = redirectErrorMessage(typeof params.error === "string" ? params.error : undefined);

  await protect({ guestOnly: true, returnTo: next });

  const signUpHref = next === "/" ? "/sign-up" : `/sign-up?next=${encodeURIComponent(next)}`;

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Pick up where you left off."
      footer={
        <>
          New here?{" "}
          <Link href={signUpHref} className="text-foreground underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <FormAlert tone="error" message={error} />
      <OAuthButtons providers={enabledSocialProviders} next={next} />
      {(enabledSocialProviders.github || enabledSocialProviders.google) && <AuthDivider />}
      <SignInForm next={next} />
    </AuthLayout>
  );
}
