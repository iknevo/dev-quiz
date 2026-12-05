import { LoadingLabel } from "@/components/common/frame-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * The play screen while categories load. It lives in the (index) group so it
 * only wraps /play itself: /play/[slug] and /play/mix must keep real 404s,
 * which a streamed loading screen would turn into 200s.
 */
export default function PlayLoading() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10">
      <LoadingLabel>Loading categories…</LoadingLabel>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-80 max-w-full" />
      </div>
      <Skeleton className="h-11 w-full" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-7 w-48" />
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      </div>
    </div>
  );
}
