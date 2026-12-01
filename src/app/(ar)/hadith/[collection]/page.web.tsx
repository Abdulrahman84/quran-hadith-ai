import { CollectionPage, collectionMetadata } from "@/components/sources/hadith-pages";

type Props = {
  params: Promise<{ collection: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};

export async function generateMetadata({ params }: Props) {
  return collectionMetadata(await params, "ar");
}

export default async function Page({ params, searchParams }: Props) {
  return <CollectionPage language="ar" params={await params} searchParams={await searchParams} />;
}
