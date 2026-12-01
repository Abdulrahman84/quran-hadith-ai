import { SurahPage, surahMetadata } from "@/components/sources/quran-pages";

type Props = { params: Promise<{ surah: string }> };

export const revalidate = 604800;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props) {
  return surahMetadata(await params, "en");
}

export default async function Page({ params }: Props) {
  return <SurahPage language="en" params={await params} />;
}
