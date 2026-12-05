/** The tabs of `/profile`, in display order. The first is the default. */
export const PROFILE_TABS = ["overview", "categories", "topics", "history"] as const;

export type ProfileTab = (typeof PROFILE_TABS)[number];

/** Read `?tab=`; anything unknown opens the first tab. */
export function toProfileTab(value: unknown): ProfileTab {
  return PROFILE_TABS.find((tab) => tab === value) ?? PROFILE_TABS[0];
}
