import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/site";

// Crawlers that use up bandwidth without bringing visitors. Search engines, link previews and
// assistants that link back to the site (OAI-SearchBot, PerplexityBot) are left out on purpose.
const seoCrawlers = [
  "AhrefsBot",
  "SemrushBot",
  "MJ12bot",
  "DotBot",
  "BLEXBot",
  "DataForSeoBot",
  "serpstatbot",
  "Barkrowler",
];

// Google-Extended and Applebot-Extended only opt out of model training; Google and Apple search
// still index the site.
const trainingCrawlers = [
  "GPTBot",
  "ClaudeBot",
  "CCBot",
  "Bytespider",
  "Meta-ExternalAgent",
  "Amazonbot",
  "cohere-training-data-crawler",
  "Diffbot",
  "Google-Extended",
  "Applebot-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/api/", "/dashboard"] },
      { userAgent: [...seoCrawlers, ...trainingCrawlers], disallow: "/" },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
