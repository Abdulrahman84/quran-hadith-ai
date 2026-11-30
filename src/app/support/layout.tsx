import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Help and contact",
  description: "Ask a question, report a wrong answer or suggest a feature for Sanad.",
  alternates: { canonical: "/support" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
