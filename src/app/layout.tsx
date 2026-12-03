import type { Metadata } from "next";
import { Geist, Geist_Mono, Silkscreen } from "next/font/google";

import { cn } from "@/lib/utils";

import { SiteHeader } from "@/components/common/site-header";

import "./globals.css";
import { UserMenu } from "@/features/auth/components/user-menu";
import { Providers } from "@/providers";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
const silkscreen = Silkscreen({
  variable: "--font-silkscreen",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "DevQuiz", template: "%s · DevQuiz" },
  description: "Practice frontend, backend, React, Next.js and more - one pixel at a time.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "h-full antialiased",
        geistSans.variable,
        geistMono.variable,
        silkscreen.variable
      )}
    >
      <body className="flex min-h-full flex-col">
        <Providers>
          <SiteHeader account={<UserMenu />} />
          {children}
        </Providers>
      </body>
    </html>
  );
}
