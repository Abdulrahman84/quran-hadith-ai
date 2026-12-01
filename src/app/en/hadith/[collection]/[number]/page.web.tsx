import { HadithPage, hadithMetadata } from "@/components/sources/hadith-pages";

type Props = { params: Promise<{ collection: string; number: string }> };

export const revalidate = 604800;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props) {
  return hadithMetadata(await params, "en");
}

export default async function Page({ params }: Props) {
  return <HadithPage language="en" params={await params} />;
}
