import { useMutation } from "@tanstack/react-query";

import { useTRPC } from "@/services/trpc/client";

export function useSetPassword() {
  const trpc = useTRPC();

  return useMutation(trpc.auth.setPassword.mutationOptions());
}
