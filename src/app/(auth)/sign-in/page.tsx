import type { Metadata } from "next";
import Link from "next/link";

import { enabledSocialProviders } from "@/lib/auth";

import { AuthDivider, AuthLayout } from "@/features/auth/components/auth-layout";
import { BanNotice } from "@/features/auth/components/ban-notice";
import { FormAlert } from "@/features/auth/components/form-alert";
import { OAuthButtons } from "@/features/auth/components/oauth-buttons";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { getBanNotice } from "@/features/auth/server/ban-notice";
import { redirectErrorMessage } from "@/features/auth/utils/auth-errors";
import { safeRedirect } from "@/features/auth/utils/safe-redirect";
import { protect } from "@/features/auth/utils/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const params = await searchParams;
  const next = safeRedirect(typeof params.next === "string" ? params.next : null);
  // A repeated param arrives as an array; the last value is the newest.
  const last = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value.at(-1) : value;
  const code = last(params.error);
  const banned = code === "BANNED_USER";
  // Password and link flows pass the signed token as `ban`; OAuth passes it as `error_description`.
  const banNotice = banned
    ? await getBanNotice(last(params.ban) ?? last(params.error_description) ?? null)
    : null;
  const error = banned ? null : redirectErrorMessage(code, last(params.via));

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
      {banned && <BanNotice notice={banNotice} />}
      <FormAlert tone="error" message={error} />
      <FormAlert
        tone="success"
        message={
          last(params.deleted) === "1" ? "Your account and all its data have been deleted." : null
        }
      />
      <OAuthButtons providers={enabledSocialProviders} next={next} />
      {(enabledSocialProviders.github || enabledSocialProviders.google) && <AuthDivider />}
      <SignInForm next={next} />
    </AuthLayout>
  );
}
