import { AuthDivider, AuthLayout } from "../components/auth-layout";
import { FormAlert } from "../components/form-alert";
import { OAuthButtons } from "../components/oauth-buttons";
import { SignInForm } from "../components/sign-in-form";
import { redirectErrorMessage } from "../utils/auth-errors";
import { safeRedirect } from "../utils/safe-redirect";
import { getSession } from "../utils/session";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { enabledSocialProviders } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInRoute({ searchParams }: PageProps<"/sign-in">) {
  const params = await searchParams;
  const next = safeRedirect(typeof params.next === "string" ? params.next : null);
  const error = redirectErrorMessage(typeof params.error === "string" ? params.error : undefined);

  if (await getSession()) redirect(next);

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
