"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type PlayOptions, SfxContext } from "@/contexts/sfx-context";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { SOUNDS, type SoundName, type Wave } from "@/services/sfx/sounds";

type ToneModule = typeof import("tone");
type Engine = {
  Tone: ToneModule;
  volume: InstanceType<ToneModule["Volume"]>;
  synths: Record<Wave, InstanceType<ToneModule["PolySynth"]>>;
};

/**
 * Tone.js is loaded lazily, the first time a sound is needed after a user
 * gesture. That keeps it out of the initial bundle and satisfies browser
 * autoplay rules.
 */
async function createEngine(): Promise<Engine> {
  const Tone = await import("tone");
  await Tone.start();
  const volume = new Tone.Volume(-12).toDestination();
  const make = (type: Wave) =>
    new Tone.PolySynth(Tone.Synth, {
      oscillator: { type },
      envelope: { attack: 0.001, decay: 0.04, sustain: 0.25, release: 0.04 },
    }).connect(volume);
  return {
    Tone,
    volume,
    synths: {
      square: make("square"),
      triangle: make("triangle"),
      sawtooth: make("sawtooth"),
    },
  };
}

function toDb(Tone: ToneModule, volume: number) {
  return volume <= 0 ? Number.NEGATIVE_INFINITY : Tone.gainToDb(volume) - 6;
}

export function SfxProvider({ children }: { children: React.ReactNode }) {
  const [muted, setMuted] = useLocalStorage("dq:muted", false);
  const [volume, setVolume] = useLocalStorage("dq:volume", 0.6);
  const [ready, setReady] = useState(false);
  const engineRef = useRef<Promise<Engine> | null>(null);

  const getEngine = useCallback(() => {
    engineRef.current ??= createEngine()
      .then((engine) => {
        setReady(true);
        return engine;
      })
      .catch((error: unknown) => {
        engineRef.current = null; // allow a retry on the next gesture
        throw error;
      });
    return engineRef.current;
  }, []);

  // Warm up on the first gesture, as long as sound is on.
  useEffect(() => {
    if (muted) return;
    const warm = () => void getEngine().catch(() => {});
    window.addEventListener("pointerdown", warm, { once: true });
    window.addEventListener("keydown", warm, { once: true });
    return () => {
      window.removeEventListener("pointerdown", warm);
      window.removeEventListener("keydown", warm);
    };
  }, [muted, getEngine]);

  // Keep the master volume in sync.
  useEffect(() => {
    if (!ready) return;
    void getEngine().then(({ Tone, volume: node }) => {
      node.volume.value = toDb(Tone, volume);
    });
  }, [ready, volume, getEngine]);

  const play = useCallback(
    (name: SoundName, options?: PlayOptions) => {
      if (muted && !options?.force) return;
      const level = options?.volume ?? volume;
      if (level <= 0) return;
      void getEngine()
        .then(({ Tone, synths, volume: node }) => {
          node.volume.value = toDb(Tone, level);
          const now = Tone.now() + 0.01;
          for (const step of SOUNDS[name]) {
            synths[step.wave].triggerAttackRelease(step.note, step.dur, now + step.at);
          }
        })
        .catch(() => {
          // The audio context can be refused (no gesture yet, or blocked). Sound is optional.
        });
    },
    [muted, volume, getEngine]
  );

  const value = useMemo(
    () => ({ play, muted, setMuted, volume, setVolume, ready }),
    [play, muted, setMuted, volume, setVolume, ready]
  );

  return <SfxContext value={value}>{children}</SfxContext>;
}
