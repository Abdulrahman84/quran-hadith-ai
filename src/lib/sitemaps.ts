import "server-only";

import { hadithPaths } from "@/components/sources/hadith-pages";
import { quranSitemapPaths } from "@/components/sources/quran-pages";
import { listHadithCollections, listHadithNumbers } from "@/lib/sources/hadith";
import { localizedPath, publicRoutes, siteUrl } from "@/lib/site";

// /sitemap.xml is an index of smaller sitemaps: Google takes at most 50,000 URLs per file,
// and the Quran and hadith pages come to about 80,000 across both languages.

type SitemapEntry = { path: string; priority: number };

const collectionSitemapPrefix = "hadith-";

export function sitemapNames() {
  return ["pages", "quran", ...listHadithCollections().map((collection) => `${collectionSitemapPrefix}${collection.slug}`)];
}

function sitemapEntries(name: string): SitemapEntry[] | null {
  if (name === "pages") {
    return [
      ...publicRoutes.map((route) => ({ path: route, priority: route === "/" ? 1 : 0.6 })),
      { path: hadithPaths.index, priority: 0.7 },
    ];
  }

  if (name === "quran") {
    return quranSitemapPaths().map((path) => ({ path, priority: path.split("/").length <= 3 ? 0.7 : 0.5 }));
  }

  if (name.startsWith(collectionSitemapPrefix)) {
    const collection = listHadithCollections().find((entry) => `${collectionSitemapPrefix}${entry.slug}` === name);

    if (!collection) {
      return null;
    }

    return [
      { path: hadithPaths.collection(collection.slug), priority: 0.6 },
      ...listHadithNumbers(collection).map((number) => ({ path: hadithPaths.hadith(collection.slug, number), priority: 0.5 })),
    ];
  }

  return null;
}

export function sitemapIndexXml() {
  const items = sitemapNames()
    .map((name) => `<sitemap><loc>${siteUrl}/sitemaps/${name}.xml</loc></sitemap>`)
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>\n`;
}

/** Each page is listed in both languages, each entry linking to the other with hreflang. */
export function sitemapXml(name: string) {
  const entries = sitemapEntries(name);

  if (!entries) {
    return null;
  }

  const urls = entries.flatMap(({ path, priority }) => {
    const arabic = escapeXml(`${siteUrl}${localizedPath(path, "ar")}`);
    const english = escapeXml(`${siteUrl}${localizedPath(path, "en")}`);
    const alternates =
      `<xhtml:link rel="alternate" hreflang="ar" href="${arabic}"/>` +
      `<xhtml:link rel="alternate" hreflang="en" href="${english}"/>` +
      `<xhtml:link rel="alternate" hreflang="x-default" href="${arabic}"/>`;

    return [arabic, english].map((url) => `<url><loc>${url}</loc>${alternates}<priority>${priority}</priority></url>`);
  });

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    `${urls.join("\n")}\n</urlset>\n`
  );
}

function escapeXml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
