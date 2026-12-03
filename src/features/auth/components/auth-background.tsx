"use client";

import dynamic from "next/dynamic";

import { useMediaQuery } from "@/hooks/use-media-query";

// Loaded only when the panel is visible (lg+), so phones never download or run the WebGL code.
const PixelBlast = dynamic(() => import("@/components/backgrounds/pixel-blast"), { ssr: false });

/** Sweetie 16 gold pixels with sky-blue highlights under the cursor. */
export function AuthBackground() {
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  if (!isDesktop) return null;

  return (
    // Pixel Blast forces `relative` on its own root, so position it with a wrapper instead.
    <div aria-hidden="true" className="absolute inset-0">
      <PixelBlast
        variant="square"
        pixelSize={5}
        color="#ffcd75"
        accentColor="#41a6f6"
        patternScale={2.5}
        patternDensity={1.1}
        speed={0.45}
        edgeFade={0.2}
        hoverEffect="reveal"
        hoverRadius={160}
        enableRipples
        transparent
      />
    </div>
  );
}
