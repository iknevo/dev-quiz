"use client";

import { authCall } from "../utils/auth-call";
import { authErrorMessage } from "../utils/auth-errors";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

import { UserAvatar } from "@/components/common/user-avatar";
import {
  BookmarkIcon,
  ChartIcon,
  LogoutIcon,
  PencilIcon,
  ShieldIcon,
  SlidersIcon,
  UserIcon,
} from "@/components/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";

import { hasRole } from "@/features/core/types/user.types";
import { useNavigate } from "@/hooks/use-navigate";

/** Header account control: a sign-in button for guests, a menu for signed-in users. */
export function UserMenu() {
  const router = useRouter();
  const navigate = useNavigate();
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
    const { error } = await authCall(() => authClient.signOut());

    if (error) {
      toast.add({
        type: "error",
        title: "Couldn't sign out",
        description: authErrorMessage(error),
      });

      return;
    }
    queryClient.clear();
    navigate("/");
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
        <UserAvatar image={user.image} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="text-foreground block truncate text-sm">{user.name}</span>
            <span className="block truncate">{user.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLinkItem render={<Link href="/profile" />}>
          <UserIcon /> Profile
        </DropdownMenuLinkItem>
        <DropdownMenuLinkItem render={<Link href="/review" />}>
          <ChartIcon /> Review mistakes
        </DropdownMenuLinkItem>
        <DropdownMenuLinkItem render={<Link href="/saved" />}>
          <BookmarkIcon /> Saved questions
        </DropdownMenuLinkItem>
        <DropdownMenuLinkItem render={<Link href="/settings" />}>
          <SlidersIcon /> Settings
        </DropdownMenuLinkItem>
        {hasRole(user.role, "contributor") && (
          <DropdownMenuLinkItem render={<Link href="/contribute" />}>
            <PencilIcon /> Contribute
          </DropdownMenuLinkItem>
        )}
        {user.role === "admin" && (
          <DropdownMenuLinkItem render={<Link href="/admin" />}>
            <ShieldIcon /> Admin
          </DropdownMenuLinkItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={signOut}>
          <LogoutIcon /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
