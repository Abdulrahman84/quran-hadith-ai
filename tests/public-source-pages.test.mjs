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

function record(overrides) {
  return { sourceKind: "quran", sourceReference: "", surahNumber: null, ayahNumber: null, ...overrides };
}

test("cited records link to their Quran or hadith page", () => {
  const { sourcePagePath, parseSunnahUrl } = loadModule("src/lib/sources/source-paths.ts");

  assert.equal(sourcePagePath(record({ surahNumber: 2, ayahNumber: 255 })), "/quran/2/255");
  assert.equal(sourcePagePath(record({ sourceKind: "tafsir", surahNumber: 1, ayahNumber: 7 })), "/quran/1/7");
  assert.equal(sourcePagePath(record({ surahNumber: 115, ayahNumber: 1 })), null);
  assert.equal(sourcePagePath(record({ surahNumber: 2, ayahNumber: null })), null);

  const hadith = (url) => sourcePagePath(record({ sourceKind: "hadith", sourceReference: url }));

  assert.equal(hadith("https://sunnah.com/bukhari:1"), "/hadith/bukhari/1");
  assert.equal(hadith("https://sunnah.com/muslim:8a"), "/hadith/muslim/8a");
  assert.equal(hadith("https://sunnah.com/abudawud:1697/1698a"), "/hadith/abudawud/1697-1698a");
  assert.equal(hadith("https://sunnah.com/malik:1"), null, "collections without pages get no link");
  assert.equal(hadith("Sahih al-Bukhari 1"), null);
  assert.equal(parseSunnahUrl("https://sunnah.com/bukhari:5709-5712").number, "5709-5712");
});

test("the linked hadith collections are exactly the ones with pages", () => {
  const { hadithPageSlugs } = loadModule("src/lib/sources/source-paths.ts");
  const slugs = [...readSource("src/lib/sources/hadith.ts").matchAll(/^  ([a-z]+): "[a-z_]+",$/gm)].map((match) => match[1]);

  assert.deepEqual([...hadithPageSlugs], slugs);
});

test("search, check and shared answer cards link each citation to its page", () => {
  for (const file of ["src/components/search/source-record-card.tsx", "src/components/check/check-source-card.tsx"]) {
    assert.match(readSource(file), /<SourcePageLink language=\{language\} record=\{record\} t=\{t\} \/>/, file);
  }

  // The app bundle has no source pages, so the app links to the website.
  assert.match(readSource("src/components/source-page-link.tsx"), /isNativeApp[\s\S]*\$\{siteUrl\}\$\{href\}/);
});
