import type { Language } from "@/lib/i18n";

export const siteUrl = "https://sanaddai.com";

export const siteName = "Sanad AI";

export const siteTitles: Record<Language, string> = {
  ar: "سند: القرآن والتفسير والحديث بمصادرها",
  en: "Sanad AI: Quran, Tafsir & Hadith with Sources",
};

export const siteDescriptions: Record<Language, string> = {
  ar: "ابحث في القرآن والتفسير والحديث بالعربية أو الإنجليزية. كل إجابة مبنية فقط على النصوص المسترجعة، ويظهر كل نص مع مصدره ودرجة الحديث.",
  en: "Search the Quran, tafsir and hadith in Arabic or English. Every answer is built only from retrieved texts, each shown with its source and hadith grade.",
};

export const publicRoutes = ["/", "/how-it-works", "/source-policy", "/privacy", "/support"] as const;

export type PublicRoute = (typeof publicRoutes)[number];

const englishPrefix = "/en";

/** Arabic lives at the bare path and English under /en, so each language has its own indexable URL. */
export function localizedPath(path: string, language: Language) {
  if (language === "ar") {
    return path;
  }

  return path === "/" ? englishPrefix : `${englishPrefix}${path}`;
}

export function languageFromPath(pathname: string): Language {
  return pathname === englishPrefix || pathname.startsWith(`${englishPrefix}/`) ? "en" : "ar";
}

export function pathWithoutLanguage(pathname: string) {
  if (languageFromPath(pathname) === "ar") {
    return pathname;
  }

  return pathname.slice(englishPrefix.length) || "/";
}

export function languageAlternates(path: string, language: Language) {
  return {
    canonical: localizedPath(path, language),
    languages: {
      ar: localizedPath(path, "ar"),
      en: localizedPath(path, "en"),
      "x-default": localizedPath(path, "ar"),
    },
  };
}
