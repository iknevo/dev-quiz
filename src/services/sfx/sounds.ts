/**
 * 8-bit sound effects as plain data, synthesized by Tone.js at runtime (there
 * are no audio files). To tune a sound, edit its steps:
 * `at` and `dur` are in seconds, `note` is scientific pitch notation.
 */
export type Wave = "square" | "triangle" | "sawtooth";

export type SoundStep = {
  note: string;
  dur: number;
  at: number;
  wave: Wave;
};

export const SOUNDS = {
  click: [{ note: "C6", dur: 0.03, at: 0, wave: "square" }],
  select: [
    { note: "G5", dur: 0.04, at: 0, wave: "square" },
    { note: "C6", dur: 0.05, at: 0.045, wave: "square" },
  ],
  correct: [
    { note: "C5", dur: 0.07, at: 0, wave: "square" },
    { note: "E5", dur: 0.07, at: 0.07, wave: "square" },
    { note: "G5", dur: 0.07, at: 0.14, wave: "square" },
    { note: "C6", dur: 0.16, at: 0.21, wave: "square" },
  ],
  wrong: [
    { note: "A2", dur: 0.12, at: 0, wave: "sawtooth" },
    { note: "F2", dur: 0.22, at: 0.12, wave: "sawtooth" },
  ],
  tick: [{ note: "A5", dur: 0.02, at: 0, wave: "triangle" }],
  finish: [
    { note: "C5", dur: 0.1, at: 0, wave: "square" },
    { note: "C5", dur: 0.1, at: 0.12, wave: "square" },
    { note: "C5", dur: 0.1, at: 0.24, wave: "square" },
    { note: "G5", dur: 0.12, at: 0.36, wave: "square" },
    { note: "E5", dur: 0.1, at: 0.5, wave: "square" },
    { note: "G5", dur: 0.12, at: 0.62, wave: "square" },
    { note: "C6", dur: 0.35, at: 0.76, wave: "square" },
    { note: "C4", dur: 0.35, at: 0.76, wave: "triangle" },
  ],
} as const satisfies Record<string, readonly SoundStep[]>;

export type SoundName = keyof typeof SOUNDS;
export const SOUND_NAMES = Object.keys(SOUNDS) as SoundName[];
