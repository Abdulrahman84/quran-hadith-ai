import { NextResponse, type NextRequest } from "next/server";

import { corsHeaders, getAllowedOrigins, isAllowedOrigin } from "@/lib/cors";
import { visitLogLine } from "@/lib/visit-log";

const allowedOrigins = getAllowedOrigins();

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    return apiResponse(request);
  }

  console.log(visitLogLine(request.headers.get("user-agent"), pathname));

  return NextResponse.next();
}

// The mobile apps bundle the UI and call this API cross-origin, so /api/*
// answers CORS preflights and tags responses for the app origins only.
function apiResponse(request: NextRequest) {
  const origin = request.headers.get("origin");
  const allowed = isAllowedOrigin(origin, allowedOrigins);

  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: allowed ? 204 : 403,
      headers: allowed ? corsHeaders(origin) : { Vary: "Origin" },
    });
  }

  const response = NextResponse.next();

  if (allowed) {
    for (const [header, value] of Object.entries(corsHeaders(origin))) {
      response.headers.set(header, value);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/api/:path*",
    // Pages, sitemaps and robots.txt, for the visit log. Static files and link prefetches are
    // left out, since they are not visits.
    {
      source: "/((?!api/|_next/|.*\\.(?:png|ico|svg|jpg|webp|webmanifest|txt|js|css|woff2)$).*)",
      missing: [{ type: "header", key: "next-router-prefetch" }],
    },
    "/robots.txt",
  ],
};
