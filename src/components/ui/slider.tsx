import { Slider as SliderPrimitive } from "@base-ui/react/slider";
import { cn } from "cn";

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  getAriaLabel,
  ...props
}: SliderPrimitive.Root.Props & Pick<SliderPrimitive.Thumb.Props, "getAriaLabel">) {
  // One thumb per value. A plain number (not an array) means a single thumb.
  const current = value ?? defaultValue;
  const _values = Array.isArray(current)
    ? current
    : typeof current === "number"
      ? [current]
      : [min, max];

  return (
    <SliderPrimitive.Root
      className={cn("data-horizontal:w-full data-vertical:h-full", className)}
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      thumbAlignment="edge"
      {...props}
    >
      <SliderPrimitive.Control className="relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col">
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="border-border bg-muted relative grow overflow-hidden border-2 p-0.5 select-none data-horizontal:h-5 data-horizontal:w-full data-vertical:h-full data-vertical:w-5"
        >
          <SliderPrimitive.Indicator
            data-slot="slider-range"
            className="bg-[repeating-linear-gradient(90deg,var(--primary)_0_10px,transparent_10px_12px)] bg-clip-content select-none data-horizontal:h-full data-vertical:w-full"
          />
        </SliderPrimitive.Track>
        {Array.from({ length: _values.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={index}
            getAriaLabel={getAriaLabel}
            className="border-pixel-shadow bg-foreground pixel-shadow-sm hover:bg-accent focus-visible:outline-ring active:bg-accent relative block h-7 w-4 shrink-0 border-2 select-none after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50"
          />
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}

export { Slider };
