"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";

import {
  defaultLanguage,
  dictionaries,
  getLanguageDirection,
  isLanguage,
  languageStorageKey,
  type Language,
  type TranslationKey,
} from "@/lib/i18n";
import { isNativeApp } from "@/lib/native-app";
import { localizedPath, pathWithoutLanguage } from "@/lib/site";
import { trackEvent } from "@/lib/web-analytics";

type I18nContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
  /** The link for an internal path in the current language (/en/... for English on the web). */
  localize: (path: string) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);
const languageChangeEvent = "sanad-language-change";

function applyDocumentLanguage(language: Language) {
  document.documentElement.lang = language;
  document.documentElement.dir = getLanguageDirection(language);
  document.documentElement.dataset.language = language;
}

function getStoredLanguage() {
  if (typeof window === "undefined") {
    return defaultLanguage;
  }

  const savedLanguage = window.localStorage.getItem(languageStorageKey);
  return isLanguage(savedLanguage) ? savedLanguage : defaultLanguage;
}

function subscribeToLanguageChange(onStoreChange: () => void) {
  window.addEventListener(languageChangeEvent, onStoreChange);
  window.addEventListener("storage", onStoreChange);

  return () => {
    window.removeEventListener(languageChangeEvent, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

// On the web the URL decides the language (English under /en), so each
// language has its own indexable pages. The app bundle has no language URLs
// and keeps the choice in localStorage instead.
export function I18nProvider({ children, routeLanguage }: { children: ReactNode; routeLanguage: Language }) {
  const storedLanguage = useSyncExternalStore(subscribeToLanguageChange, getStoredLanguage, () => defaultLanguage);
  const language = isNativeApp ? storedLanguage : routeLanguage;
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    applyDocumentLanguage(language);
  }, [language]);

  // Someone who picked English before English had its own URLs still lands
  // on English pages.
  useEffect(() => {
    if (!isNativeApp && routeLanguage === "ar" && window.localStorage.getItem(languageStorageKey) === "en") {
      router.replace(localizedPath(pathname, "en"));
    }
  }, [pathname, routeLanguage, router]);

  const setLanguage = useCallback(
    (nextLanguage: Language) => {
      if (nextLanguage !== language) {
        trackEvent("Language Switch", { from: language, to: nextLanguage });
      }

      window.localStorage.setItem(languageStorageKey, nextLanguage);
      window.dispatchEvent(new Event(languageChangeEvent));

      if (!isNativeApp && nextLanguage !== routeLanguage) {
        router.push(localizedPath(pathWithoutLanguage(pathname), nextLanguage));
      }
    },
    [language, pathname, routeLanguage, router],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      setLanguage,
      t: (key) => dictionaries[language][key],
      localize: (path) => (isNativeApp ? path : localizedPath(path, language)),
    }),
    [language, setLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);

  if (context === null) {
    throw new Error("useI18n must be used inside I18nProvider.");
  }

  return context;
}
