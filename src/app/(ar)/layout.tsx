import { RootShell } from "@/components/root-shell";
import { rootMetadata, siteViewport } from "@/lib/site-metadata";

export const metadata = rootMetadata("ar");
export const viewport = siteViewport;

export default function ArabicLayout({ children }: { children: React.ReactNode }) {
  return <RootShell language="ar">{children}</RootShell>;
}
