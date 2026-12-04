import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { env } from "@/lib/env";

import { listPlayableCategories } from "@/features/core/server/categories.service";

/** The landing page, the category picker and every playable category. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Render per request: categories come from the database, which builds can't reach.
  await connection();

  const base = env.NEXT_PUBLIC_APP_URL;
  const categories = await listPlayableCategories().catch(() => []);

  return [
    { url: base, changeFrequency: "monthly", priority: 1 },
    { url: `${base}/play`, changeFrequency: "weekly", priority: 0.8 },
    ...categories
      .filter((c) => c.questionCount > 0)
      .map((c) => ({
        url: `${base}/play/${c.slug}`,
        lastModified: c.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
  ];
}
