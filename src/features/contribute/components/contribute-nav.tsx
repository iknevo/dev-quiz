"use client";

import { useMyOpenCounts } from "../hooks/use-contribute";
import { cn } from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  FlagIcon,
  GridIcon,
  ListIcon,
  PlusIcon,
  SearchIcon,
  TargetIcon,
  UploadIcon,
} from "@/components/icons";

const LINKS = [
  { href: "/contribute", label: "My submissions", icon: ListIcon, exact: true },
  { href: "/contribute/new", label: "New question", icon: PlusIcon },
  { href: "/contribute/categories/new", label: "New category", icon: GridIcon },
  { href: "/contribute/import", label: "Import", icon: UploadIcon },
  { href: "/contribute/questions", label: "Question bank", icon: SearchIcon },
  { href: "/contribute/reports", label: "Reports", icon: FlagIcon },
  { href: "/contribute/to-fix", label: "To fix", icon: TargetIcon },
] as const;

function isActive(pathname: string, link: (typeof LINKS)[number]) {
  if ("exact" in link && link.exact) {
    return pathname === link.href || pathname.startsWith("/contribute/submissions/");
  }

  return pathname === link.href || pathname.startsWith(`${link.href}/`);
}

/** A sticky column on desktop, a scrolling tab row on mobile (like the admin nav). */
export function ContributeNav() {
  const pathname = usePathname();
  const { data: counts } = useMyOpenCounts();

  return (
    <nav aria-label="Contribute" className="md:w-52 md:shrink-0">
      <p className="pixel-label text-muted-foreground mb-3 hidden text-xs md:block">Workshop</p>
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:sticky md:top-24 md:mx-0 md:flex-col md:overflow-visible md:px-0">
        {LINKS.map((link) => {
          const active = isActive(pathname, link);
          const Icon = link.icon;
          const badge = link.href === "/contribute" ? counts?.changesRequested : 0;

          return (
            <li key={link.href} className="shrink-0">
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "pixel-label flex h-10 items-center gap-2 border-2 px-3 text-xs whitespace-nowrap outline-offset-2",
                  active
                    ? "border-pixel-shadow bg-primary text-primary-foreground pixel-shadow-sm"
                    : "hover:bg-muted border-transparent"
                )}
              >
                <Icon className="pixelated size-6" aria-hidden="true" />
                {link.label}
                {badge ? (
                  <span className="bg-destructive text-destructive-foreground border-pixel-shadow ml-auto border-2 px-1.5 tabular-nums">
                    <span className="sr-only">, </span>
                    {badge}
                    <span className="sr-only"> sent back</span>
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
