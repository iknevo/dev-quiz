import { CheckIcon, WarningIcon } from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";

/** Error or success banner at the top of an auth form. Announced to screen readers. */
export function FormAlert({
  tone,
  message,
}: {
  tone: "error" | "success";
  message: string | null;
}) {
  if (!message) return null;

  return (
    <Alert variant={tone === "error" ? "destructive" : "success"} role="alert">
      {tone === "error" ? <WarningIcon /> : <CheckIcon />}
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
