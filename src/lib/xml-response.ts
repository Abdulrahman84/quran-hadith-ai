import { promisify } from "node:util";
import { gzip } from "node:zlib";

const gzipAsync = promisify(gzip);

/**
 * XML gzipped for clients that accept it. Next.js sends route handler XML uncompressed, and the
 * sitemaps add up to about 29 MB raw but under 1 MB gzipped.
 */
export async function xmlResponse(request: Request, xml: string) {
  const headers = new Headers({
    "Content-Type": "application/xml; charset=utf-8",
    "Cache-Control": "public, max-age=86400",
    Vary: "Accept-Encoding",
  });

  if (!acceptsGzip(request.headers.get("accept-encoding"))) {
    return new Response(xml, { headers });
  }

  headers.set("Content-Encoding", "gzip");

  return new Response(new Uint8Array(await gzipAsync(xml)), { headers });
}

export function acceptsGzip(acceptEncoding: string | null) {
  return (acceptEncoding ?? "").split(",").some((entry) => {
    const [encoding, ...parameters] = entry.trim().toLowerCase().split(/\s*;\s*/);

    return encoding === "gzip" && !parameters.some((parameter) => /^q=0(\.0*)?$/.test(parameter));
  });
}
