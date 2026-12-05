import { FrameSkeleton, LoadingLabel } from "@/components/common/frame-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProfileLoading() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <LoadingLabel>Loading your profile…</LoadingLabel>
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-11 w-full" />
      <FrameSkeleton lines={3} />
      <FrameSkeleton lines={4} />
    </div>
  );
}
