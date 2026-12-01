import { resolveAnalyticsHost } from "@/lib/web-analytics";
import { getClientIp } from "@/lib/server/client-ip";

// First-party relay for Plausible page view and custom events (see src/lib/web-analytics.ts).
// Only the event body, the user agent and the visitor's IP go upstream: Plausible needs the
// last two to count unique visitors with a daily salted hash, and stores neither. Cookies and
// other request headers are not forwarded. Not part of the mobile static export (.ts route).

const maxEventBytes = 4096;

export async function POST(request: Request) {
  if (!process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN?.trim()) {
    return new Response(null, { status: 404 });
  }

  const body = await request.text();

  if (body.length > maxEventBytes) {
    return new Response(null, { status: 413 });
  }

  const headers = new Headers({ "Content-Type": "application/json" });
  const userAgent = request.headers.get("user-agent");
  const clientIp = getClientIp(request);

  if (userAgent) {
    headers.set("User-Agent", userAgent);
  }

  if (clientIp !== "unknown") {
    headers.set("X-Forwarded-For", clientIp);
  }

  try {
    const upstream = await fetch(`${resolveAnalyticsHost(process.env.ANALYTICS_HOST)}/api/event`, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(5000),
    });

    return new Response(null, { status: upstream.status });
  } catch {
    // A lost visit count must never surface as an error to the reader.
    return new Response(null, { status: 202 });
  }
}
