import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Jersey_10 } from "next/font/google";
import { Suspense } from "react";

import { cn } from "@/lib/utils";

import { NavigationProgress } from "@/components/common/navigation-progress";
import { SiteHeader } from "@/components/common/site-header";
import { Signature } from "@/components/ui/signature";

import "./globals.css";
import { UserMenu } from "@/features/auth/components/user-menu";
import { Providers } from "@/providers";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
// Chunky arcade pixel face for UI chrome. Unlike Silkscreen it has clear digits
// and real lowercase, so scores, labels and headings stay readable.
const jersey = Jersey_10({ variable: "--font-jersey", weight: "400", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "DevQuiz", template: "%s · DevQuiz" },
  description: "Practice frontend, backend, React, Next.js and more - one pixel at a time.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("h-full antialiased", geistSans.variable, geistMono.variable, jersey.variable)}
    >
      <body className="flex min-h-full flex-col">
        <Providers>
          {/* useSearchParams needs a Suspense boundary, or static pages bail out to client rendering. */}
          <Suspense fallback={null}>
            <NavigationProgress />
          </Suspense>
          <SiteHeader account={<UserMenu />} />
          {children}
          <Signature />
          <ReactQueryDevtools initialIsOpen={false} />
        </Providers>
      </body>
    </html>
  );
}
