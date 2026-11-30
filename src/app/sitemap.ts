import type { MetadataRoute } from "next";

import { localizedPath, publicRoutes, siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return publicRoutes.flatMap((route) => {
    const languages = { ar: `${siteUrl}${localizedPath(route, "ar")}`, en: `${siteUrl}${localizedPath(route, "en")}` };

    return (["ar", "en"] as const).map((language) => ({
      url: languages[language],
      changeFrequency: route === "/" ? "weekly" : "monthly",
      priority: route === "/" ? 1 : 0.6,
      alternates: { languages },
    }));
  });
}
