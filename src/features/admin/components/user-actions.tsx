"use client";

import { useUserMutations } from "../hooks/use-admin-users";
import type { AdminUser } from "../server/users.service";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { LockIcon, LogoutIcon, MenuIcon, ShieldIcon, UserIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";

import { BanDialog } from "./ban-dialog";
import { ROLES, ROLE_LABELS, type Role } from "@/features/core/types/user.types";
import { toastError } from "@/utils/toast-error";

const ROLE_CHANGED: Record<Role, string> = {
  user: "Now a player",
  contributor: "Now a contributor",
  admin: "Now an admin",
};

/**
 * Role, ban and session actions for one user. Hidden for yourself: admins
 * can't change their own role or ban themselves. `refresh` re-renders server
 * pages (the detail page) after a change.
 */
export function UserActions({
  user,
  isSelf,
  showProfileLink = false,
  refresh = false,
}: {
  user: AdminUser;
  isSelf: boolean;
  showProfileLink?: boolean;
  refresh?: boolean;
}) {
  const router = useRouter();
  const { setRole, ban, unban, revokeSessions } = useUserMutations();
  const [banOpen, setBanOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  if (isSelf) return null;

  const run = async (title: string, action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      toast.add({ type: "success", title: done, description: user.name });
      if (refresh) router.refresh();

      return true;
    } catch (error) {
      toastError(title, error);

      return false;
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${user.name}`} />}
        >
          <MenuIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {showProfileLink && (
            <>
              <DropdownMenuLinkItem render={<Link href={`/admin/users/${user.id}`} />}>
                <UserIcon /> View details
              </DropdownMenuLinkItem>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <ShieldIcon /> Role
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-44">
              <DropdownMenuGroup>
                <DropdownMenuRadioGroup
                  value={user.role}
                  onValueChange={(value: Role) => {
                    if (value === user.role) return;
                    void run(
                      "Couldn't change the role",
                      () => setRole.mutateAsync({ userId: user.id, role: value }),
                      ROLE_CHANGED[value]
                    );
                  }}
                >
                  {ROLES.map((role) => (
                    <DropdownMenuRadioItem
                      key={role}
                      value={role}
                      closeOnClick
                      disabled={setRole.isPending}
                    >
                      {ROLE_LABELS[role]}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem onClick={() => setSignOutOpen(true)}>
            <LogoutIcon /> Sign out everywhere
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {user.banned ? (
            <DropdownMenuItem
              onClick={() =>
                run("Couldn't unban", () => unban.mutateAsync({ userId: user.id }), "Ban lifted")
              }
            >
              <LockIcon /> Unban
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              variant="destructive"
              disabled={user.role === "admin"}
              onClick={() => setBanOpen(true)}
            >
              <LockIcon /> {user.role === "admin" ? "Ban (remove admin first)" : "Ban…"}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <BanDialog
        open={banOpen}
        onOpenChange={setBanOpen}
        userName={user.name}
        pending={ban.isPending}
        onConfirm={async ({ reason, days }) => {
          const ok = await run(
            "Couldn't ban",
            () => ban.mutateAsync({ userId: user.id, reason: reason || null, days }),
            "User banned"
          );

          if (ok) setBanOpen(false);
        }}
      />
      <ConfirmDialog
        open={signOutOpen}
        onOpenChange={setSignOutOpen}
        title={`Sign ${user.name} out everywhere?`}
        description="Every session on every device ends. They can sign in again unless banned."
        confirmLabel="Sign out"
        pending={revokeSessions.isPending}
        onConfirm={async () => {
          const ok = await run(
            "Couldn't sign them out",
            () => revokeSessions.mutateAsync({ userId: user.id }),
            "Signed out everywhere"
          );

          if (ok) setSignOutOpen(false);
        }}
      />
    </>
  );
}
