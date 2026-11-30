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

test("Check treats wrongly decoded Arabic as unreadable", () => {
  const { isUnreadableCheckText } = loadModule("src/lib/check/text-normalization.ts");

  // "اطلبوا العلم ولو في الصين" decoded as Mac Roman instead of UTF-8.
  assert.equal(isUnreadableCheckText("ÿßÿ∑ŸÑŸàÿß ÿßŸÑÿπŸÑŸÖ ŸàŸÑŸà ŸÅŸä ÿßŸÑÿµŸäŸÜ"), true);
  assert.equal(isUnreadableCheckText("123 456 !!"), true);

  assert.equal(isUnreadableCheckText("اطلبوا العلم ولو في الصين"), false);
  assert.equal(isUnreadableCheckText("إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ"), false);
  assert.equal(isUnreadableCheckText("Actions are judged by intentions"), false);
  // Transliteration with a few diacritics is still readable.
  assert.equal(isUnreadableCheckText("Innamā al-aʿmālu bil-niyyāt"), false);
});

test("Check rejects unreadable text in the panel and the API", () => {
  const panel = readSource("src/components/check/check-panel.tsx");
  const route = readSource("src/app/api/check/route.ts");

  assert.match(panel, /isUnreadableCheckText\(checkedText\)/);
  assert.match(route, /isUnreadableCheckText\(text\)/);
  assert.match(route, /check_text_unreadable/);
});

test("Arabic titles name every hadith collection, whatever its id spelling", () => {
  const { formatSourceRecordTitle } = loadModule("src/lib/retrieval/source-display.ts");
  const hadith = (collection, displayName) => ({
    collection,
    displayName,
    sourceKind: "hadith",
    reference: "13:27",
    surahName: null,
    tafsirSource: null,
  });

  assert.equal(formatSourceRecordTitle(hadith("abu_dawud", "Sunan Abi Dawud"), "ar"), "سنن أبي داود 13:27");
  assert.equal(formatSourceRecordTitle(hadith("abudawud", "Sunan Abu Dawud"), "ar"), "سنن أبي داود 13:27");
  assert.equal(formatSourceRecordTitle(hadith("other", "Sunan Abi Dawud"), "ar"), "سنن أبي داود 13:27");
  assert.equal(formatSourceRecordTitle(hadith("ibn_majah", "Sunan Ibn Majah"), "ar"), "سنن ابن ماجه 13:27");
});

test("Citation chips use the same title function as the source cards", () => {
  const labels = readSource("src/lib/llm/grounded-answer/record-labels.ts");

  assert.match(labels, /formatSourceRecordTitle\(record, "ar"\)/);
  assert.doesNotMatch(labels, /function arabicHadithCollectionName/);
});
