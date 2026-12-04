import type { Metadata } from "next";
import Link from "next/link";

import { StatusScreen } from "@/components/common/status-screen";
import { HomeIcon, PlayIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Not found", robots: { index: false } };

export default function NotFound() {
  return (
    <StatusScreen
      code="404"
      title="stage not found"
      actions={
        <>
          <Link href="/play" className={buttonVariants()}>
            <PlayIcon />
            Play a quiz
          </Link>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            <HomeIcon />
            Home
          </Link>
        </>
      }
    >
      <p>This page doesn&apos;t exist, or you don&apos;t have access to it.</p>
    </StatusScreen>
  );
}
