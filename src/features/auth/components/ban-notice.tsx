import type { BanNotice as BanNoticeData } from "../server/ban-notice";

import { supportMailto } from "@/lib/site";

import { LockIcon } from "@/components/icons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

/**
 * Why a sign-in was refused. With no verified details (a stale or edited link)
 * it still says the account is suspended, just without the reason.
 */
export function BanNotice({ notice }: { notice: BanNoticeData | null }) {
  return (
    <Alert variant="destructive" role="alert">
      <LockIcon />
      <AlertTitle>This account is suspended</AlertTitle>
      <AlertDescription>
        {notice ? (
          <>
            {notice.reason && (
              <p>
                <span className="font-semibold">Reason:</span> {notice.reason}
              </p>
            )}
            <p>
              {notice.until
                ? `You can sign in again after ${dateFormat.format(notice.until)} UTC.`
                : "It stays suspended until an admin lifts it."}
            </p>
          </>
        ) : (
          <p>You can&apos;t sign in right now.</p>
        )}
        <p>
          If you think this is a mistake,{" "}
          <a href={supportMailto("Account suspended")} className="underline underline-offset-4">
            contact support
          </a>
          .
        </p>
      </AlertDescription>
    </Alert>
  );
}
