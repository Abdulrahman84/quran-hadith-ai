import assert from "node:assert/strict";
import test from "node:test";
import { gunzipSync } from "node:zlib";

import { createTsRequire } from "./helpers/ts-require.mjs";

const requireTs = createTsRequire(import.meta.filename);
const { xmlResponse } = requireTs("../src/lib/xml-response.ts");
const { default: robots } = requireTs("../src/app/robots.ts");

const xml = `<urlset>${"<url><loc>https://sanaddai.com/quran/2/255</loc></url>".repeat(500)}</urlset>`;

function request(acceptEncoding) {
  return new Request("https://sanaddai.com/sitemap.xml", {
    headers: acceptEncoding ? { "accept-encoding": acceptEncoding } : {},
  });
}

test("sitemaps are gzipped for clients that accept it", async () => {
  const response = await xmlResponse(request("br, gzip;q=0.8"), xml);
  const body = Buffer.from(await response.arrayBuffer());

  assert.equal(response.headers.get("content-encoding"), "gzip");
  assert.equal(response.headers.get("vary"), "Accept-Encoding");
  assert.ok(body.length < xml.length / 10);
  assert.equal(gunzipSync(body).toString("utf8"), xml);
});

test("clients that do not accept gzip get plain XML", async () => {
  for (const acceptEncoding of [undefined, "br", "gzip;q=0", "gzip; q=0.0"]) {
    const response = await xmlResponse(request(acceptEncoding), xml);

    assert.equal(response.headers.get("content-encoding"), null, String(acceptEncoding));
    assert.equal(await response.text(), xml);
  }
});

test("robots.txt blocks SEO and training crawlers but not search engines", () => {
  const { rules } = robots();
  const blocked = rules.filter((rule) => rule.disallow === "/").flatMap((rule) => [...rule.userAgent]);

  for (const crawler of ["AhrefsBot", "SemrushBot", "GPTBot", "CCBot", "Bytespider"]) {
    assert.ok(blocked.includes(crawler), crawler);
  }

  for (const crawler of ["*", "Googlebot", "Bingbot", "Applebot", "OAI-SearchBot", "facebookexternalhit"]) {
    assert.ok(!blocked.includes(crawler), crawler);
  }

  const everyoneElse = rules.find((rule) => rule.userAgent === "*");
  assert.equal(everyoneElse.allow, "/");
  assert.deepEqual([...everyoneElse.disallow], ["/api/", "/dashboard"]);
});
