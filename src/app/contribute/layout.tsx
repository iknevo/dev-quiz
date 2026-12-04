import { ContributeNav } from "@/features/contribute/components/contribute-nav";

/**
 * Contributor chrome only. Each page checks `protect({ role: "contributor" })`
 * itself: a layout doesn't re-render on client navigation, so it can't be the guard.
 */
export default function ContributeLayout({ children }: LayoutProps<"/contribute">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 md:flex-row md:py-10">
      <ContributeNav />
      <main id="main" className="flex min-w-0 flex-1 flex-col gap-6">
        {children}
      </main>
    </div>
  );
}
