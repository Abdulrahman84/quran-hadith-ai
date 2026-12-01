import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";

import ts from "typescript";

function readSource(relativePath) {
  return fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");
}

// Loads a TypeScript module with no runtime imports.
function loadModule(relativePath) {
  const filename = path.join(process.cwd(), relativePath);
  const transpiled = ts.transpileModule(readSource(relativePath), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: filename,
  }).outputText;
  const sandbox = { exports: {}, module: { exports: {} } };
  sandbox.exports = sandbox.module.exports;
  vm.runInNewContext(transpiled, sandbox, { filename });
  return sandbox.module.exports;
}

const routes = [
  "quran/page.web.tsx",
  "quran/[surah]/page.web.tsx",
  "quran/[surah]/[ayah]/page.web.tsx",
  "hadith/page.web.tsx",
  "hadith/[collection]/page.web.tsx",
  "hadith/[collection]/[number]/page.web.tsx",
];

test("every source page exists in Arabic and English", () => {
  for (const route of routes) {
    const arabic = readSource(`src/app/(ar)/${route}`);
    const english = readSource(`src/app/en/${route}`);

    assert.match(arabic, /language="ar"/, route);
    assert.match(english, /language="en"/, route);
    assert.equal(arabic.replaceAll('"ar"', '"en"'), english, route);
  }
});

test("source pages stay out of the mobile export", () => {
  const config = readSource("next.config.ts");

  // The export only counts .tsx pages; the web build also counts .web.tsx.
  assert.match(config, /pageExtensions: \["tsx"\]/);
  assert.match(config, /pageExtensions: \["web\.tsx", "tsx", "ts", "jsx", "js"\]/);

  for (const route of routes) {
    assert.ok(!fs.existsSync(path.join(process.cwd(), "src/app/(ar)", route.replace(".web.tsx", ".tsx"))), route);
  }
});

test("there is an English name for every surah", () => {
  const { englishSurahNames } = loadModule("src/lib/sources/surah-names.ts");

  assert.equal(englishSurahNames.length, 115);
  assert.equal(englishSurahNames[1], "Al-Fatihah");
  assert.equal(englishSurahNames[2], "Al-Baqarah");
  assert.equal(englishSurahNames[112], "Al-Ikhlas");
  assert.equal(englishSurahNames[114], "An-Nas");
  assert.ok(englishSurahNames.slice(1).every((name) => name.length > 0));
});

test("meta descriptions are cut at a word boundary", () => {
  const { summarize } = loadModule("src/components/sources/source-copy.ts");

  assert.equal(summarize("short text"), "short text");

  const long = "word ".repeat(60);
  const summary = summarize(long, 50);

  assert.ok(summary.length <= 51);
  assert.ok(summary.endsWith("word…"));
});

test("the sitemap index replaces the single sitemap and robots points to it", () => {
  assert.ok(!fs.existsSync(path.join(process.cwd(), "src/app/sitemap.ts")));
  assert.match(readSource("src/app/sitemap.xml/route.ts"), /sitemapIndexXml/);
  assert.match(readSource("src/lib/sitemaps.ts"), /hreflang="x-default"/);
  assert.match(readSource("src/app/robots.ts"), /sitemap\.xml/);
});

test("the footer links to the Quran and hadith pages", () => {
  const footer = readSource("src/components/site-footer.tsx");

  assert.match(footer, /localize\("\/quran"\)/);
  assert.match(footer, /localize\("\/hadith"\)/);
});
