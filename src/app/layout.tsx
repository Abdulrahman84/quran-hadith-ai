import type { Metadata, Viewport } from "next";
import { Geist_Mono, IBM_Plex_Sans_Arabic, Readex_Pro } from "next/font/google";
import { ConvexClientProvider } from "@/components/convex-client-provider";
import { I18nProvider } from "@/components/i18n-provider";
import { AppTabBar } from "@/components/native/app-tab-bar";
import { NativeAppBridge } from "@/components/native/native-app-bridge";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { isNativeApp } from "@/lib/native-app";
import { siteDescription, siteName, siteUrl } from "@/lib/site";
import "./globals.css";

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

const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteName,
  alternateName: "سند",
  url: siteUrl,
  description: siteDescription,
  inLanguage: ["ar", "en"],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "سند | Sanad AI: Quran, Tafsir & Hadith with Sources",
    template: "%s | سند Sanad AI",
  },
  description: siteDescription,
  applicationName: siteName,
  keywords: [
    "Quran search",
    "hadith search",
    "tafsir",
    "authentic hadith",
    "hadith grade",
    "verify hadith",
    "Sahih al-Bukhari",
    "Sahih Muslim",
    "Ibn Kathir",
    "بحث في القرآن",
    "بحث في الحديث",
    "تخريج حديث",
    "التفسير",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName,
    title: "Sanad AI: Quran, Tafsir & Hadith with Sources",
    description: siteDescription,
    locale: "ar_SA",
    alternateLocale: ["en_US"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Sanad AI: Quran, Tafsir & Hadith with Sources",
    description: siteDescription,
  },
  verification: {
    google: "P4KIgp2oN1afFuRDLRHg20NkD-cAUvc-WTVaow1cbuk",
  },
  icons: {
    icon: [{ url: "/brand/sanad-favicon.svg?v=seal", type: "image/svg+xml" }],
    apple: "/brand/sanad-app-icon.png?v=seal",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets the mobile app webviews draw under the notch and home indicator;
  // globals.css pads the header and page with the safe-area insets.
  viewportFit: "cover",
  themeColor: "#f6f1e7",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      dir="rtl"
      lang="ar"
      data-native-app={isNativeApp ? "" : undefined}
      className={`${ibmPlexSansArabic.variable} ${readexPro.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <ConvexClientProvider>
          <I18nProvider>
            <SiteHeader />
            {children}
            {isNativeApp ? <AppTabBar /> : <SiteFooter />}
            {isNativeApp ? <NativeAppBridge /> : null}
          </I18nProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
