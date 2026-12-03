import { TRPCClientError } from "@trpc/client";

import { toast } from "@/components/ui/toast";

/** The message a failed admin call shows: Zod field errors first, then the server's text. */
export function errorMessage(error: unknown) {
  if (error instanceof TRPCClientError) {
    const fieldErrors = (error.data as { zodError?: { fieldErrors?: Record<string, string[]> } })
      ?.zodError?.fieldErrors;
    const first = fieldErrors && Object.values(fieldErrors).flat()[0];

    if (first) return first;
    if (error.message === "Failed to fetch") return "Network error. Check your connection.";

    return error.message;
  }

  return "Something went wrong. Try again.";
}

export function toastError(title: string, error: unknown) {
  toast.add({ type: "error", title, description: errorMessage(error) });
}
