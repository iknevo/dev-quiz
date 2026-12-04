import { FrameSkeleton, LoadingLabel } from "@/components/common/frame-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function SavedLoading() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
      <LoadingLabel>Loading your saved questions…</LoadingLabel>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-full" />
      </div>
      <FrameSkeleton lines={4} />
    </div>
  );
}
