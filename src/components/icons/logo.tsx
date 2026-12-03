import { cn } from "cn";

/**
 * The "?" block: 12×12 pixel art drawn with SVG rects. Its colours follow the
 * theme tokens, so it works in light and dark.
 */
const QUESTION_MARK: Array<[x: number, y: number, w: number]> = [
  [4, 2, 4],
  [3, 3, 2],
  [7, 3, 2],
  [7, 4, 2],
  [6, 5, 2],
  [5, 6, 2],
  [5, 7, 2],
  [5, 9, 2],
];
const RIVETS: Array<[number, number]> = [
  [1, 1],
  [10, 1],
  [1, 10],
  [10, 10],
];

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={cn("size-6", className)}
    >
      <rect width="12" height="12" fill="var(--pixel-shadow)" />
      <rect x="1" y="1" width="10" height="10" fill="var(--sw-4)" />
      {RIVETS.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="var(--sw-3)" />
      ))}
      {QUESTION_MARK.map(([x, y, w]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height="1" fill="var(--sw-0)" />
      ))}
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="pixel-label text-base">DevQuiz</span>
    </span>
  );
}
