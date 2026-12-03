"use client";

import { useTheme } from "next-themes";
import dynamic from "next/dynamic";

import { useMediaQuery } from "@/hooks/use-media-query";

// Loaded only when the panel is visible (lg+), so phones never download or run the WebGL code.
const PixelBlast = dynamic(() => import("@/components/backgrounds/pixel-blast"), { ssr: false });

/**
 * Sweetie 16 pixels that follow the theme. Dark: gold, revealed in sky blue
 * under the cursor. Light: royal blue, revealed in coral, drawn with Pixel
 * Blast's light mode, which darkens highlights instead of whitening them.
 */
const PALETTES = {
  dark: { color: "#ffcd75", accentColor: "#41a6f6" },
  light: { color: "#3b5dc9", accentColor: "#ef7d57" },
} as const;

export function AuthBackground() {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "light" ? "light" : "dark";

  if (!isDesktop) return null;

  return (
    // Pixel Blast forces `relative` on its own root, so position it with a wrapper instead.
    <div aria-hidden="true" className="absolute inset-0">
      <PixelBlast
        variant="square"
        pixelSize={5}
        color={PALETTES[theme].color}
        accentColor={PALETTES[theme].accentColor}
        lightMode={theme === "light"}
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
