"use client";

import { useContext } from "react";

import { SfxContext } from "@/contexts/sfx-context";

export function useSfx() {
  const ctx = useContext(SfxContext);
  if (!ctx) throw new Error("useSfx must be used inside <SfxProvider>");
  return ctx;
}
