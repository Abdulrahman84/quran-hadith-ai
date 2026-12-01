import { sitemapXml } from "@/lib/sitemaps";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const xml = name.endsWith(".xml") ? sitemapXml(name.slice(0, -".xml".length)) : null;

  if (!xml) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
