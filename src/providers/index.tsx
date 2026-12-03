"use client";

import { ThemeProvider } from "next-themes";
import { NuqsAdapter } from "nuqs/adapters/next/app";

import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

import { SfxProvider } from "./sfx-provider";
import { TRPCReactProvider } from "@/services/trpc/client";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
    >
      <TRPCReactProvider>
        <NuqsAdapter>
          <TooltipProvider>
            <SfxProvider>
              <Toaster>{children}</Toaster>
            </SfxProvider>
          </TooltipProvider>
        </NuqsAdapter>
      </TRPCReactProvider>
    </ThemeProvider>
  );
}
