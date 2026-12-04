"use client";

import { usePendingReviewCount } from "../hooks/use-admin-review";
import { cn } from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  ChartIcon,
  CheckDoubleIcon,
  FlagIcon,
  GridIcon,
  LayoutIcon,
  ListIcon,
  UploadIcon,
  UsersIcon,
} from "@/components/icons";

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: ChartIcon, exact: true },
  { href: "/admin/users", label: "Users", icon: UsersIcon },
  { href: "/admin/tracks", label: "Tracks", icon: LayoutIcon },
  { href: "/admin/categories", label: "Categories", icon: GridIcon },
  { href: "/admin/questions", label: "Questions", icon: ListIcon },
  { href: "/admin/questions/import", label: "Import", icon: UploadIcon, exact: true },
  { href: "/admin/review", label: "Review", icon: CheckDoubleIcon },
  { href: "/admin/reports", label: "Reports", icon: FlagIcon },
] as const;

function isActive(pathname: string, link: (typeof LINKS)[number]) {
  if ("exact" in link && link.exact) return pathname === link.href;
  if (link.href === "/admin/questions" && pathname === "/admin/questions/import") return false;

  return pathname === link.href || pathname.startsWith(`${link.href}/`);
}

/** A sticky column on desktop, a scrolling tab row on mobile. Hidden while reviewing a submission. */
export function AdminNav() {
  const pathname = usePathname();
  const { data: pendingReviews } = usePendingReviewCount();

  // Reviewing a submission is a focus mode: the page needs the full width for
  // the question, its diff and the editor. It has its own way back to the queue.
  if (/^\/admin\/review\/[^/]+$/.test(pathname)) return null;

  return (
    <nav aria-label="Admin" className="md:w-52 md:shrink-0">
      <p className="pixel-label text-muted-foreground mb-3 hidden text-xs md:block">Control room</p>
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:sticky md:top-24 md:mx-0 md:flex-col md:overflow-visible md:px-0">
        {LINKS.map((link) => {
          const active = isActive(pathname, link);
          const Icon = link.icon;
          const badge = link.href === "/admin/review" ? pendingReviews : 0;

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
                  <span className="bg-accent text-accent-foreground border-pixel-shadow ml-auto border-2 px-1.5 tabular-nums">
                    <span className="sr-only">, </span>
                    {badge}
                    <span className="sr-only"> to review</span>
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
