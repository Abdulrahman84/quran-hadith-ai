import { QuranIndexPage, quranIndexMetadata } from "@/components/sources/quran-pages";

// Rendered on request: the source databases are not present when the Docker image is built.
export const dynamic = "force-dynamic";

export const metadata = quranIndexMetadata("en");

export default function Page() {
  return <QuranIndexPage language="en" />;
}
