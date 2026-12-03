"use client";

import { createContext } from "react";

import type { SoundName } from "@/services/sfx/sounds";

export type PlayOptions = {
  /** Play even before `muted` has been saved, e.g. the confirmation blip when unmuting. */
  force?: boolean;
  /** Volume (0 to 1) for this one play, e.g. previewing a level the slider just set. */
  volume?: number;
};

export type SfxContextValue = {
  play: (name: SoundName, options?: PlayOptions) => void;
  muted: boolean;
  setMuted: (muted: boolean) => void;
  /** 0 to 1 */
  volume: number;
  setVolume: (volume: number) => void;
  /** True once Tone.js has loaded and the audio context is running. */
  ready: boolean;
};

export const SfxContext = createContext<SfxContextValue | null>(null);
