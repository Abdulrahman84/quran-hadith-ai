import type { Metadata, Viewport } from "next";

import { dictionaries, type Language, type TranslationKey } from "@/lib/i18n";
import { languageAlternates, siteDescriptions, siteName, siteTitles, siteUrl, type PublicRoute } from "@/lib/site";

const keywords: Record<Language, string[]> = {
  ar: ["بحث في القرآن", "بحث في الحديث", "تخريج حديث", "درجة الحديث", "التفسير", "تفسير ابن كثير", "صحيح البخاري", "صحيح مسلم"],
  en: ["Quran search", "hadith search", "tafsir", "authentic hadith", "hadith grade", "verify hadith", "Sahih al-Bukhari", "Sahih Muslim", "Ibn Kathir"],
};

const openGraphLocales: Record<Language, { locale: string; alternateLocale: string }> = {
  ar: { locale: "ar_SA", alternateLocale: "en_US" },
  en: { locale: "en_US", alternateLocale: "ar_SA" },
};

export const siteViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets the mobile app webviews draw under the notch and home indicator;
  // globals.css pads the header and page with the safe-area insets.
  viewportFit: "cover",
  themeColor: "#f6f1e7",
};

export function rootMetadata(language: Language): Metadata {
  const title = siteTitles[language];
  const description = siteDescriptions[language];

  return {
    metadataBase: new URL(siteUrl),
    title: { default: title, template: `%s | ${language === "ar" ? "سند" : siteName}` },
    description,
    applicationName: siteName,
    keywords: keywords[language],
    alternates: languageAlternates("/", language),
    openGraph: { type: "website", siteName, title, description, ...openGraphLocales[language] },
    twitter: { card: "summary_large_image", title, description },
    verification: { google: "P4KIgp2oN1afFuRDLRHg20NkD-cAUvc-WTVaow1cbuk" },
    icons: {
      icon: [{ url: "/brand/sanad-favicon.svg?v=seal", type: "image/svg+xml" }],
      apple: "/brand/sanad-app-icon.png?v=seal",
    },
  };
}

// Page titles and descriptions reuse the on-page copy, so search results match what visitors see.
const pageCopy: Record<Exclude<PublicRoute, "/">, { title: TranslationKey; description: TranslationKey }> = {
  "/how-it-works": { title: "how.eyebrow", description: "how.intro" },
  "/source-policy": { title: "policy.eyebrow", description: "policy.intro" },
  "/privacy": { title: "privacy.title", description: "privacy.intro" },
  "/support": { title: "support.title", description: "support.intro" },
};

export function pageMetadata(path: Exclude<PublicRoute, "/">, language: Language): Metadata {
  const copy = pageCopy[path];
  const dictionary = dictionaries[language];

  return {
    title: dictionary[copy.title],
    description: dictionary[copy.description],
    alternates: languageAlternates(path, language),
  };
}
