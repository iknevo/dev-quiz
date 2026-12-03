"use client";

import { authCall } from "../utils/auth-call";
import { authErrorMessage } from "../utils/auth-errors";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";

import { GithubIcon, GoogleIcon, LoaderIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

type Provider = "github" | "google";

const LABELS: Record<Provider, string> = { github: "GitHub", google: "Google" };
const ICONS = { github: GithubIcon, google: GoogleIcon };

export function OAuthButtons({
  providers,
  next,
}: {
  providers: Record<Provider, boolean>;
  next: string;
}) {
  const [pending, setPending] = useState<Provider | null>(null);
  const enabled = (Object.keys(providers) as Provider[]).filter((p) => providers[p]);

  if (enabled.length === 0) return null;

  const signIn = async (provider: Provider) => {
    setPending(provider);
    const { error } = await authCall(() =>
      authClient.signIn.social({
        provider,
        callbackURL: next,
        errorCallbackURL: "/sign-in?error=oauth",
      })
    );

    // On success the browser is already redirecting to the provider.
    if (error) {
      setPending(null);
      toast.add({ type: "error", title: "Sign-in failed", description: authErrorMessage(error) });
    }
  };

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {enabled.map((provider) => {
        const Icon = pending === provider ? LoaderIcon : ICONS[provider];

        return (
          <Button
            key={provider}
            type="button"
            variant="outline"
            disabled={pending !== null}
            onClick={() => signIn(provider)}
          >
            <Icon
              data-icon="inline-start"
              className={pending === provider ? "animate-pixel-spin" : undefined}
            />
            {LABELS[provider]}
          </Button>
        );
      })}
    </div>
  );
}
