import "server-only";

import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import { headers } from "next/headers";
import { cache } from "react";

import { createTRPCContext } from "./init";
import { makeQueryClient } from "./query-client";
import { appRouter, createCaller } from "./root";

/** Stable QueryClient per request. */
export const getQueryClient = cache(makeQueryClient);

const createContext = cache(async () =>
  createTRPCContext({ headers: new Headers(await headers()) }),
);

/** Use in Server Components: `prefetch(trpc.x.y.queryOptions())`. */
export const trpc = createTRPCOptionsProxy({
  ctx: createContext,
  router: appRouter,
  queryClient: getQueryClient,
});

/** Direct server-side calls (no cache), e.g. for metadata or redirects. */
export const caller = cache(async () => createCaller(await createContext()));

export function HydrateClient({ children }: { children: React.ReactNode }) {
  return (
    <HydrationBoundary state={dehydrate(getQueryClient())}>
      {children}
    </HydrationBoundary>
  );
}

// biome-ignore lint/suspicious/noExplicitAny: matches tRPC's documented helper signature
export function prefetch<T extends ReturnType<any>>(queryOptions: T) {
  const queryClient = getQueryClient();
  // biome-ignore lint/suspicious/noExplicitAny: see above
  const opts = queryOptions as any;
  if (opts.queryKey?.[1]?.type === "infinite") {
    void queryClient.prefetchInfiniteQuery(opts);
  } else {
    void queryClient.prefetchQuery(opts);
  }
}
