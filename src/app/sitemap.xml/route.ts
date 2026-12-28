import { sitemapIndexXml } from "@/lib/sitemaps";
import { xmlResponse } from "@/lib/xml-response";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return xmlResponse(request, sitemapIndexXml());
}
