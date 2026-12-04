import type { Metadata } from "next";

import { FormAlert } from "@/features/auth/components/form-alert";
import { ConnectedAccounts } from "@/features/auth/components/settings/connected-accounts";
import { DeleteAccount } from "@/features/auth/components/settings/delete-account";
import { PasswordSection } from "@/features/auth/components/settings/password-form";
import { ProfileForm } from "@/features/auth/components/settings/profile-form";
import { getSignInMethods } from "@/features/auth/server/sign-in-methods";
import { linkErrorMessage } from "@/features/auth/utils/auth-errors";
import { protect } from "@/features/auth/utils/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const { user } = await protect({ returnTo: "/settings" });
  const params = await searchParams;
  const last = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value.at(-1) : value;
  const methods = await getSignInMethods();
  const linkError = last(params.via) === "link" ? linkErrorMessage(last(params.error)) : null;
  const deleteFailed = last(params.delete) === "failed";

  return (
    <main id="main" className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
      <h1 className="text-3xl">Settings</h1>
      <FormAlert
        tone="error"
        message={
          deleteFailed
            ? "That delete link didn't work. It may have expired, or been opened in another browser. Request a new one below."
            : null
        }
      />
      <ProfileForm name={user.name} email={user.email} />
      <PasswordSection hasPassword={methods.hasPassword} />
      <ConnectedAccounts providers={methods.providers} linkError={linkError} />
      <DeleteAccount email={user.email} isAdmin={user.role === "admin"} />
    </main>
  );
}
