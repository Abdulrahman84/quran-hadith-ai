import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "No accounts, no ads, no tracking. What happens to the text you send to Sanad.",
  alternates: { canonical: "/privacy" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
