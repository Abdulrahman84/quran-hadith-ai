import { RootShell } from "@/components/root-shell";
import { rootMetadata, siteViewport } from "@/lib/site-metadata";

export const metadata = rootMetadata("en");
export const viewport = siteViewport;

export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return <RootShell language="en">{children}</RootShell>;
}
