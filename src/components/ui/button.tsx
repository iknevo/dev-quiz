import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { type VariantProps, cva } from "class-variance-authority";
import { cn } from "cn";

/**
 * Pixel button: a 2px outline and a hard 2px drop shadow. On press it moves
 * into its own shadow (`pixel-press`). Labels use the pixel font in caps.
 * Icons are sized on the 12px grid so they stay sharp.
 */
const buttonVariants = cva(
  "group/button pixel-label inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap border-2 border-pixel-shadow bg-clip-padding outline-none focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "pixel-shadow-sm pixel-press bg-primary text-primary-foreground hover:brightness-110",
        secondary:
          "pixel-shadow-sm pixel-press bg-secondary text-secondary-foreground hover:brightness-110",
        outline:
          "pixel-shadow-sm pixel-press border-border bg-background text-foreground hover:bg-muted aria-expanded:bg-muted",
        ghost:
          "border-transparent bg-transparent hover:bg-muted hover:text-foreground aria-expanded:bg-muted",
        destructive:
          "pixel-shadow-sm pixel-press bg-destructive text-destructive-foreground hover:brightness-110",
        success:
          "pixel-shadow-sm pixel-press bg-success text-success-foreground hover:brightness-110",
        accent: "pixel-shadow-sm pixel-press bg-accent text-accent-foreground hover:brightness-105",
        link: "border-transparent bg-transparent text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-10 px-4 text-sm has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3 [&_svg:not([class*='size-'])]:size-6",
        xs: "h-7 gap-1 px-2 text-[10px] [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 px-3 text-xs [&_svg:not([class*='size-'])]:size-3",
        lg: "h-12 px-6 text-base [&_svg:not([class*='size-'])]:size-6",
        icon: "size-10 [&_svg:not([class*='size-'])]:size-6",
        "icon-xs": "size-7 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 [&_svg:not([class*='size-'])]:size-6",
        "icon-lg": "size-12 [&_svg:not([class*='size-'])]:size-6",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
