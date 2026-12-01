import { HadithIndexPage, hadithIndexMetadata } from "@/components/sources/hadith-pages";

// Rendered on request: the source databases are not present when the Docker image is built.
export const dynamic = "force-dynamic";

export const metadata = hadithIndexMetadata("en");

export default function Page() {
  return <HadithIndexPage language="en" />;
}
