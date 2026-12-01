import { Geist_Mono, IBM_Plex_Sans_Arabic, Readex_Pro } from "next/font/google";
import type { ReactNode } from "react";

import { ConvexClientProvider } from "@/components/convex-client-provider";
import { I18nProvider } from "@/components/i18n-provider";
import { AppTabBar } from "@/components/native/app-tab-bar";
import { NativeAppBridge } from "@/components/native/native-app-bridge";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WebAnalytics } from "@/components/web-analytics";
import { getLanguageDirection, type Language } from "@/lib/i18n";
import { isNativeApp } from "@/lib/native-app";
import { siteDescriptions, siteName, siteUrl } from "@/lib/site";
import "@/app/globals.css";

const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-geist-sans",
  weight: ["400", "500", "600", "700"],
  subsets: ["arabic", "latin"],
});

// Headings and the wordmark: a modern Arabic and Latin face drawn as one
// family, so both scripts share the same weight and rhythm.
const readexPro = Readex_Pro({
  variable: "--font-display",
  weight: ["600", "700"],
  subsets: ["arabic", "latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** The html shell shared by the Arabic and English root layouts. */
export function RootShell({ language, children }: { language: Language; children: ReactNode }) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    alternateName: "سند",
    url: siteUrl,
    description: siteDescriptions[language],
    inLanguage: language,
  };

  return (
    <html
      dir={getLanguageDirection(language)}
      lang={language}
      data-native-app={isNativeApp ? "" : undefined}
      className={`${ibmPlexSansArabic.variable} ${readexPro.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <ConvexClientProvider>
          <I18nProvider routeLanguage={language}>
            <SiteHeader />
            {children}
            {isNativeApp ? <AppTabBar /> : <SiteFooter />}
            {isNativeApp ? <NativeAppBridge /> : <WebAnalytics />}
          </I18nProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
