import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sources",
  description: "The Quran, six tafsir works and the six major hadith collections that Sanad searches, with where each text and hadith grade comes from.",
  alternates: { canonical: "/source-policy" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
