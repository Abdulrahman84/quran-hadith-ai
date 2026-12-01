import { pageMetadata } from "@/lib/site-metadata";

export const metadata = pageMetadata("/privacy", "ar");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
