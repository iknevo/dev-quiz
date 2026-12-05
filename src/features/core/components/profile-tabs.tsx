import { PROFILE_TABS, type ProfileTab } from "../utils/profile-tab";
import type { ReactNode } from "react";

import { UrlTabs } from "@/components/common/url-tabs";

const LABELS: Record<ProfileTab, ReactNode> = {
  overview: "Overview",
  categories: "Categories",
  // Four labels don't fit a 320px screen with the long one.
  topics: (
    <>
      <span className="min-[360px]:hidden">Topics</span>
      <span className="hidden min-[360px]:inline">Weak topics</span>
    </>
  ),
  history: "History",
};

/**
 * A player's stats as tabs, kept in `?tab=`: `/profile` and the admin user
 * page. History's page links should carry `tab=history`.
 */
export function ProfileTabs({
  initialTab,
  panels,
}: {
  initialTab: ProfileTab;
  panels: Record<ProfileTab, ReactNode>;
}) {
  return (
    <UrlTabs
      param="tab"
      initialValue={initialTab}
      tabs={PROFILE_TABS.map((value) => ({
        value,
        label: LABELS[value],
        panel: panels[value],
      }))}
      listClassName="gap-0 sm:gap-1"
      triggerClassName="px-1.5 sm:px-3"
      panelClassName="flex flex-col gap-6 pt-4"
    />
  );
}
