import { cn } from "cn";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-blink bg-muted rounded-none", className)}
      {...props}
    />
  );
}

export { Skeleton };
