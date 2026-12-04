import type { MetadataRoute } from "next";

import { env } from "@/lib/env";

/** Index the public pages only: quizzes, results, accounts and admin are private. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/quiz", "/profile", "/review", "/styleguide"],
    },
    sitemap: `${env.NEXT_PUBLIC_APP_URL}/sitemap.xml`,
  };
}
