"use client";

import { VolumeHighIcon, VolumeIcon, VolumeLowIcon, VolumeOffIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";

import { useSfx } from "@/hooks/use-sfx";

/** Volume used when unmuting while the saved level is 0, so unmute is never silent. */
const FALLBACK_VOLUME = 0.6;

function LevelIcon({ level }: { level: number }) {
  if (level <= 0) return <VolumeOffIcon />;
  if (level < 0.34) return <VolumeLowIcon />;
  if (level < 0.67) return <VolumeIcon />;

  return <VolumeHighIcon />;
}

/**
 * Header sound control. The button's icon shows the current level, and
 * clicking it opens a 10-step slider plus a mute toggle. Dragging the slider
 * above 0 unmutes, and releasing it plays a short preview at the new level.
 */
export function VolumeControl() {
  const { muted, setMuted, volume, setVolume, play } = useSfx();
  const effective = muted ? 0 : volume;
  const percent = Math.round(effective * 100);
  const label = effective === 0 ? "off" : `${percent}%`;

  const toggleMute = () => {
    if (muted || volume === 0) {
      const next = volume === 0 ? FALLBACK_VOLUME : volume;

      setVolume(next);
      setMuted(false);
      play("select", { force: true, volume: next });
    } else {
      setMuted(true);
    }
  };

  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant="outline" size="icon" aria-label={`Sound effects: ${label}`} />}
      >
        <LevelIcon level={effective} />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <PopoverHeader>
          <PopoverTitle>Sound effects</PopoverTitle>
        </PopoverHeader>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon-sm"
            aria-pressed={effective === 0}
            aria-label={effective === 0 ? "Unmute sound effects" : "Mute sound effects"}
            onClick={toggleMute}
          >
            {effective === 0 ? <VolumeOffIcon /> : <VolumeHighIcon />}
          </Button>
          <Slider
            min={0}
            max={100}
            step={10}
            value={percent}
            getAriaLabel={() => "Volume"}
            onValueChange={(value) => {
              const next = (Array.isArray(value) ? (value[0] ?? 0) : value) / 100;

              setVolume(next);
              if (next > 0 && muted) setMuted(false);
            }}
            onValueCommitted={(value) => {
              const next = (Array.isArray(value) ? (value[0] ?? 0) : value) / 100;

              play("select", { force: true, volume: next });
            }}
          />
          <span className="pixel-label w-12 shrink-0 text-right text-xs tabular-nums">{label}</span>
        </div>
      </PopoverContent>
    </Popover>
  );
}
