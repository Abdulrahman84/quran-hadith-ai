import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How it works",
  description: "Sanad searches the Quran, tafsir and hadith first, then writes a short answer only from the texts it found, and checks every citation before showing it.",
  alternates: { canonical: "/how-it-works" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
