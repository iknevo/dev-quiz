"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

import { ChartIcon, LogoutIcon, ShieldIcon, UserIcon } from "@/components/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

function Avatar({ name, image }: { name: string; image?: string | null }) {
  if (image) {
    // Provider avatars are tiny remote images; rendered pixelated to match the theme.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" className="pixelated size-full object-cover" />;
  }

  return <span className="pixel-label text-base">{name.trim()[0]?.toUpperCase() ?? "?"}</span>;
}

/** Header account control: a sign-in button for guests, a menu for signed-in users. */
export function UserMenu() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session, isPending } = authClient.useSession();

  if (isPending) return <Skeleton className="size-10" />;

  if (!session) {
    return (
      <Link href="/sign-in" className={buttonVariants()}>
        Sign in
      </Link>
    );
  }

  const { user } = session;
  const signOut = async () => {
    await authClient.signOut();
    queryClient.clear();
    router.push("/");
    router.refresh();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            aria-label={`Account menu for ${user.name}`}
            className="overflow-hidden p-0"
          />
        }
      >
        <Avatar name={user.name} image={user.image} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="text-foreground block truncate text-sm">{user.name}</span>
            <span className="block truncate">{user.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/profile")}>
          <UserIcon /> Profile
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/review")}>
          <ChartIcon /> Review mistakes
        </DropdownMenuItem>
        {user.role === "admin" && (
          <DropdownMenuItem onClick={() => router.push("/admin")}>
            <ShieldIcon /> Admin
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={signOut}>
          <LogoutIcon /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
