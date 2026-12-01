import { AyahPage, ayahMetadata } from "@/components/sources/quran-pages";

type Props = { params: Promise<{ surah: string; ayah: string }> };

export const revalidate = 604800;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props) {
  return ayahMetadata(await params, "ar");
}

export default async function Page({ params }: Props) {
  return <AyahPage language="ar" params={await params} />;
}
