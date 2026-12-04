import "server-only";

import type { Provider, SignInMethods } from "../types/sign-in-methods.types";
import { headers } from "next/headers";

import { auth, enabledSocialProviders } from "@/lib/auth";

/** The signed-in user's password and connected OAuth accounts. */
export async function getSignInMethods(): Promise<SignInMethods> {
  const accounts = await auth.api.listUserAccounts({ headers: await headers() });
  const idFor = (provider: string) => accounts.find((a) => a.providerId === provider)?.id ?? null;
  const providers = (Object.keys(enabledSocialProviders) as Provider[])
    .filter((provider) => enabledSocialProviders[provider] || idFor(provider))
    .map((provider) => ({ provider, accountId: idFor(provider) }));

  return {
    hasPassword: accounts.some((a) => a.providerId === "credential"),
    providers,
  };
}
