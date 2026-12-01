import type { NextConfig } from "next";

// MOBILE_EXPORT=1 (set by `npm run mobile:build`) produces the static UI bundle
// for the Capacitor apps in out/. Only .tsx files count as app entries there,
// so the Node-only API route handlers and proxy (.ts) are left out of the
// export; the bundled UI calls the deployed API instead.
// Pages that read the source databases on the server (the public Quran and
// hadith pages) are named page.web.tsx: the web build counts "web.tsx" as a
// page extension and the export does not, so they stay out of the app bundle.
const isMobileExport = process.env.MOBILE_EXPORT === "1";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  ...(isMobileExport
    ? {
        output: "export",
        pageExtensions: ["tsx"],
        images: { unoptimized: true },
      }
    : {
        pageExtensions: ["web.tsx", "tsx", "ts", "jsx", "js"],
      }),
};

export default nextConfig;
