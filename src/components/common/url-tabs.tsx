"use client";

import { cn } from "cn";
import { type ReactNode, useState } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type UrlTab = { value: string; label: ReactNode; panel: ReactNode };

/**
 * Tabs whose active value is kept in a search param. The server renders every
 * panel and reads the param for the first paint, so switching is instant and a
 * reload or a shared link opens the same tab. Switching writes the param with
 * `replaceState` (no history entry per click); the first tab is the default and
 * leaves the param out.
 */
export function UrlTabs({
  param,
  tabs,
  initialValue,
  listClassName,
  triggerClassName,
  panelClassName,
}: {
  param: string;
  tabs: UrlTab[];
  initialValue: string;
  listClassName?: string;
  triggerClassName?: string;
  panelClassName?: string;
}) {
  const [value, setValue] = useState(initialValue);

  function select(next: string) {
    setValue(next);

    const params = new URLSearchParams(window.location.search);

    if (next === tabs[0]?.value) params.delete(param);
    else params.set(param, next);

    const query = params.toString();

    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }

  return (
    <Tabs value={value} onValueChange={(next) => select(String(next))}>
      <TabsList className={cn("w-full", listClassName)}>
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value} className={triggerClassName}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab.value} value={tab.value} className={panelClassName}>
          {tab.panel}
        </TabsContent>
      ))}
    </Tabs>
  );
}
