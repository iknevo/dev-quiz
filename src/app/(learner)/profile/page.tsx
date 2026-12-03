import type { Metadata } from "next";

import { PixelFrame } from "@/components/common/pixel-frame";
import { Badge } from "@/components/ui/badge";

import { protect } from "@/features/auth/utils/session";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { user } = await protect({ returnTo: "/profile" });

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <h1 className="text-3xl">Profile</h1>
      <PixelFrame title="player.dat">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
          <dt className="pixel-label text-muted-foreground text-xs">Name</dt>
          <dd>{user.name}</dd>
          <dt className="pixel-label text-muted-foreground text-xs">Email</dt>
          <dd className="break-all">{user.email}</dd>
          <dt className="pixel-label text-muted-foreground text-xs">Role</dt>
          <dd>
            <Badge variant={user.role === "admin" ? "accent" : "secondary"}>
              {user.role ?? "user"}
            </Badge>
          </dd>
        </dl>
      </PixelFrame>
      <p className="text-muted-foreground">
        Accuracy per category and your quiz history will appear here once you start playing.
      </p>
    </main>
  );
}
