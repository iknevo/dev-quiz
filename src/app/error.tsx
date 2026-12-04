"use client";

import Link from "next/link";
import { useEffect } from "react";

import { supportMailto } from "@/lib/site";

import { StatusScreen } from "@/components/common/status-screen";
import { HomeIcon, ReloadIcon } from "@/components/icons";
import { Button, buttonVariants } from "@/components/ui/button";

/** Runtime errors below the root layout. Server errors only expose a digest, never details. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusScreen
      code="ERR"
      title="game crashed"
      tone="destructive"
      actions={
        <>
          <Button onClick={() => retry()}>
            <ReloadIcon />
            Try again
          </Button>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            <HomeIcon />
            Home
          </Link>
        </>
      }
    >
      <p>Something broke on our side. Try again, and if it keeps happening, let us know.</p>
      <p className="text-muted-foreground mt-2 text-sm">
        <a
          href={supportMailto(`Error report${digest ? ` ${digest}` : ""}`)}
          className="underline underline-offset-4"
        >
          Report it to support
        </a>
        {digest && (
          <>
            {" · "}
            <span className="font-mono">ref {digest}</span>
          </>
        )}
      </p>
    </StatusScreen>
  );
}
