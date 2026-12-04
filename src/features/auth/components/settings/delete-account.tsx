"use client";

import { ACCOUNT_DELETED_URL, checkEmailHref } from "../../types/email-kind";
import { authCall } from "../../utils/auth-call";
import { authErrorMessage } from "../../utils/auth-errors";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";

import { PixelFrame } from "@/components/common/pixel-frame";
import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

import { useNavigate } from "@/hooks/use-navigate";

/** Deleting is confirmed by an emailed link, the same for every way of signing in. */
export function DeleteAccount({ email, isAdmin }: { email: string; isAdmin: boolean }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const request = async () => {
    setPending(true);
    const { error } = await authCall(() =>
      authClient.deleteUser({ callbackURL: ACCOUNT_DELETED_URL })
    );

    setPending(false);
    if (error) {
      toast.add({ type: "error", title: "Couldn't start", description: authErrorMessage(error) });

      return;
    }
    setOpen(false);
    navigate(checkEmailHref("delete", email));
  };

  return (
    <PixelFrame title="danger zone" tone="destructive">
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm">
          Delete your account, quiz history, stats and saved questions. This can&apos;t be undone.
        </p>
        {isAdmin ? (
          <p className="text-muted-foreground text-sm">
            Admins can&apos;t delete their account. Ask another admin to demote you first.
          </p>
        ) : (
          <Button variant="destructive" onClick={() => setOpen(true)}>
            <TrashIcon data-icon="inline-start" />
            Delete account
          </Button>
        )}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>
              We&apos;ll email a confirmation link to <strong>{email}</strong>. Open it in this
              browser to delete everything for good.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button variant="destructive" disabled={pending} onClick={request}>
              {pending ? "Sending…" : "Email me the link"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PixelFrame>
  );
}
