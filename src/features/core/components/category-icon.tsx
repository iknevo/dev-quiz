import type { CategoryColor, CategoryIconKey } from "../types/content.constants";
import { cn } from "cn";

import {
  BookOpenIcon,
  BoxIcon,
  BugIcon,
  ChartIcon,
  CloudIcon,
  CodeIcon,
  CpuIcon,
  DatabaseIcon,
  GamepadIcon,
  GitBranchIcon,
  GridIcon,
  KeyboardIcon,
  LayoutIcon,
  LightbulbIcon,
  ShieldIcon,
  SmartphoneIcon,
  TargetIcon,
  ZapIcon,
} from "@/components/icons";

export const CATEGORY_ICON_COMPONENTS: Record<CategoryIconKey, typeof CodeIcon> = {
  code: CodeIcon,
  layout: LayoutIcon,
  database: DatabaseIcon,
  zap: ZapIcon,
  bug: BugIcon,
  shield: ShieldIcon,
  book: BookOpenIcon,
  grid: GridIcon,
  keyboard: KeyboardIcon,
  lightbulb: LightbulbIcon,
  target: TargetIcon,
  gamepad: GamepadIcon,
  phone: SmartphoneIcon,
  chart: ChartIcon,
  git: GitBranchIcon,
  cpu: CpuIcon,
  cloud: CloudIcon,
  box: BoxIcon,
};

/** A category's icon on its color tile. 24px or 48px only, so the pixels stay sharp. */
export function CategoryIcon({
  icon,
  color,
  size = "md",
  className,
}: {
  icon: CategoryIconKey;
  color: CategoryColor;
  size?: "md" | "lg";
  className?: string;
}) {
  const Icon = CATEGORY_ICON_COMPONENTS[icon];

  return (
    <span
      aria-hidden="true"
      className={cn(
        "border-pixel-shadow inline-flex shrink-0 items-center justify-center border-2 text-[var(--sw-0)]",
        size === "md" ? "size-10" : "size-16",
        className
      )}
      style={{ backgroundColor: `var(--${color})` }}
    >
      <Icon className={cn("pixelated", size === "md" ? "size-6" : "size-12")} />
    </span>
  );
}
