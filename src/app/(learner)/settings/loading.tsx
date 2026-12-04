import { FrameSkeleton, LoadingLabel } from "@/components/common/frame-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsLoading() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
      <LoadingLabel>Loading your settings…</LoadingLabel>
      <Skeleton className="h-9 w-40" />
      <FrameSkeleton lines={2} />
      <FrameSkeleton lines={3} />
      <FrameSkeleton lines={2} />
    </div>
  );
}
