"use client";

import type { Provider, SignInMethods } from "../../types/sign-in-methods.types";
import { authCall } from "../../utils/auth-call";
import { authErrorMessage } from "../../utils/auth-errors";
import { FormAlert } from "../form-alert";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";

import { PixelFrame } from "@/components/common/pixel-frame";
import { GithubIcon, GoogleIcon, LoaderIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

const LABELS: Record<Provider, string> = { github: "GitHub", google: "Google" };
const ICONS = { github: GithubIcon, google: GoogleIcon };

/** Connect or disconnect GitHub and Google. Only configured providers are listed. */
export function ConnectedAccounts({
  providers,
  linkError,
}: {
  providers: SignInMethods["providers"];
  linkError: string | null;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<Provider | null>(null);

  if (providers.length === 0) return null;

  const connect = async (provider: Provider) => {
    setPending(provider);
    const { error } = await authCall(() =>
      authClient.linkSocial({
        provider,
        callbackURL: "/settings",
        // Better Auth appends its own `error` code to this URL.
        errorCallbackURL: "/settings?via=link",
      })
    );

    // On success the browser is already on its way to the provider.
    if (error) {
      setPending(null);
      toast.add({ type: "error", title: "Couldn't connect", description: authErrorMessage(error) });
    }
  };

  const disconnect = async (provider: Provider, accountId: string) => {
    setPending(provider);
    const { error } = await authCall(() => authClient.unlinkAccount({ accountId }));

    setPending(null);
    if (error) {
      toast.add({
        type: "error",
        title: "Couldn't disconnect",
        description: authErrorMessage(error),
      });

      return;
    }
    toast.add({ type: "success", title: `${LABELS[provider]} disconnected` });
    router.refresh();
  };

  return (
    <PixelFrame title="connected accounts">
      <div className="flex flex-col gap-4">
        <FormAlert tone="error" message={linkError} />
        <ul className="flex flex-col gap-3">
          {providers.map(({ provider, accountId }) => {
            const Icon = ICONS[provider];
            const busy = pending === provider;

            return (
              <li key={provider} className="flex flex-wrap items-center gap-3">
                <Icon className="size-6" aria-hidden="true" />
                <span className="font-medium">{LABELS[provider]}</span>
                {accountId && <Badge variant="success">Connected</Badge>}
                <Button
                  className="ml-auto"
                  variant="outline"
                  size="sm"
                  disabled={pending !== null}
                  onClick={() => (accountId ? disconnect(provider, accountId) : connect(provider))}
                  aria-label={`${accountId ? "Disconnect" : "Connect"} ${LABELS[provider]}`}
                >
                  {busy && <LoaderIcon data-icon="inline-start" className="animate-pixel-spin" />}
                  {accountId ? "Disconnect" : "Connect"}
                </Button>
              </li>
            );
          })}
        </ul>
        <p className="text-muted-foreground text-sm">
          You can always sign in with an email link too.
        </p>
      </div>
    </PixelFrame>
  );
}
