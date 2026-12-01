import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { createTsRequire } from "./helpers/ts-require.mjs";

const requireTs = createTsRequire(import.meta.filename);
const snapshotModule = requireTs("../src/lib/share/snapshot.ts");
const signing = requireTs("../src/lib/share/signing.ts");

function sourceRecord(overrides = {}) {
  return {
    id: "bukhari-1",
    sourceKind: "hadith",
    collection: "bukhari",
    displayName: "Sahih al-Bukhari",
    reference: "Sahih al-Bukhari 1",
    book: "Revelation",
    chapter: null,
    hadithNumber: "1",
    surahNumber: null,
    surahName: null,
    ayahNumber: null,
    verseKey: null,
    translationEdition: null,
    tafsirSource: null,
    arabicText: "إنما الأعمال بالنيات",
    englishText: "Actions are judged by intentions.",
    tafsirText: null,
    grade: { value: "Sahih", source: "al-Bukhari", sourceReference: "1", provenanceNotes: [] },
    sourceDataset: "hadith-mcp",
    sourceReference: "bukhari:1",
    provenanceNotes: ["from the local index"],
    snippet: null,
    rank: 1,
    ...overrides,
  };
}

function retrieval(overrides = {}) {
  return {
    status: "ok",
    query: "  What is the hadith on intentions?  ",
    retrievalQuery: "intentions",
    sourceMode: "quran-tafsir-hadith",
    records: [sourceRecord()],
    answer: { status: "ready", text: "Deeds count by intention [1].", citations: ["[1] Sahih al-Bukhari 1"], warnings: [] },
    warnings: [{ code: "query_expanded", message: "expanded" }],
    provenanceNotes: ["Timing: 10 ms"],
    ...overrides,
  };
}

const secret = "test-secret";

test("a search result becomes a snapshot of the question, answer, citations and sources only", () => {
  const snapshot = snapshotModule.snapshotFromRetrieval(
    retrieval({ records: [{ ...sourceRecord(), internalScore: 0.9 }] }),
    "english",
  );

  assert.deepEqual(Object.keys(snapshot), ["question", "language", "answerText", "citations", "records"]);
  assert.equal(snapshot.question, "What is the hadith on intentions?");
  assert.equal(snapshot.language, "english");
  assert.equal(snapshot.answerText, "Deeds count by intention [1].");
  assert.deepEqual([...snapshot.citations], ["[1] Sahih al-Bukhari 1"]);
  assert.equal(snapshot.records.length, 1);
  assert.equal("internalScore" in snapshot.records[0], false);
  assert.deepEqual(Object.keys(snapshot.records[0]), Object.keys(sourceRecord()));
});

test("only checked answers can be shared", () => {
  for (const answer of [
    { status: "error", text: null, citations: [], warnings: [] },
    { status: "insufficient_sources", text: null, citations: [], warnings: [] },
    { status: "ready", text: "   ", citations: [], warnings: [] },
    undefined,
  ]) {
    assert.equal(snapshotModule.snapshotFromRetrieval(retrieval({ answer }), "arabic"), null);
  }

  assert.equal(snapshotModule.snapshotFromRetrieval(retrieval({ status: "error" }), "arabic"), null);
});

test("malformed snapshots are rejected", () => {
  const valid = { question: "q", language: "arabic", answerText: "a", citations: [], records: [sourceRecord()] };

  assert.ok(snapshotModule.parseSharedAnswerSnapshot(valid));
  assert.equal(snapshotModule.parseSharedAnswerSnapshot(null), null);
  assert.equal(snapshotModule.parseSharedAnswerSnapshot({ ...valid, language: "fr" }), null);
  assert.equal(snapshotModule.parseSharedAnswerSnapshot({ ...valid, question: "" }), null);
  assert.equal(snapshotModule.parseSharedAnswerSnapshot({ ...valid, citations: [1] }), null);
  assert.equal(snapshotModule.parseSharedAnswerSnapshot({ ...valid, records: [sourceRecord({ sourceKind: "blog" })] }), null);
  assert.equal(snapshotModule.parseSharedAnswerSnapshot({ ...valid, records: [sourceRecord({ grade: "Sahih" })] }), null);
  assert.equal(
    snapshotModule.parseSharedAnswerSnapshot({ ...valid, records: Array.from({ length: 61 }, () => sourceRecord()) }),
    null,
  );
  assert.equal(
    snapshotModule.parseSharedAnswerSnapshot({ ...valid, records: [sourceRecord({ tafsirText: "x".repeat(900_000) })] }),
    null,
  );
});

test("share tokens only verify the exact snapshot the server signed", () => {
  delete process.env.DASHBOARD_INGEST_SECRET;
  const share = signing.shareableAnswer(retrieval(), "english");
  assert.equal(share, undefined, "no secret configured means nothing is shareable");

  process.env.DASHBOARD_INGEST_SECRET = secret;
  try {
    const signed = signing.shareableAnswer(retrieval(), "english");
    assert.equal(signed.language, "english");

    // The client sends the result back as JSON, so the token must survive a round trip.
    const echoed = JSON.parse(JSON.stringify({ ...retrieval(), share: signed }));
    const snapshot = snapshotModule.parseSharedAnswerSnapshot({
      question: echoed.query,
      language: echoed.share.language,
      answerText: echoed.answer.text,
      citations: echoed.answer.citations,
      records: echoed.records,
    });
    assert.equal(signing.verifySharedAnswer(snapshot, signed.token), true);

    assert.equal(signing.verifySharedAnswer({ ...snapshot, answerText: "Something else [1]." }, signed.token), false);
    assert.equal(signing.verifySharedAnswer({ ...snapshot, language: "arabic" }, signed.token), false);
    assert.equal(signing.verifySharedAnswer(snapshot, signed.token, "other-secret"), false);
    assert.equal(signing.verifySharedAnswer(snapshot, undefined), false);
    assert.equal(signing.verifySharedAnswer(snapshot, "short"), false);
  } finally {
    delete process.env.DASHBOARD_INGEST_SECRET;
  }
});

test("identical snapshots hash the same so they share one link", () => {
  const first = snapshotModule.snapshotFromRetrieval(retrieval(), "arabic");
  const second = snapshotModule.snapshotFromRetrieval(retrieval(), "arabic");
  const other = snapshotModule.snapshotFromRetrieval(retrieval(), "english");

  assert.equal(signing.sharedAnswerContentHash(first), signing.sharedAnswerContentHash(second));
  assert.notEqual(signing.sharedAnswerContentHash(first), signing.sharedAnswerContentHash(other));
});

test("share links always point at the public site in the answer's language", () => {
  assert.equal(snapshotModule.sharedAnswerUrl("Ab3dEf7hJk", "ar"), "https://sanaddai.com/a/Ab3dEf7hJk");
  assert.equal(snapshotModule.sharedAnswerUrl("Ab3dEf7hJk", "en"), "https://sanaddai.com/en/a/Ab3dEf7hJk");
  assert.equal(snapshotModule.siteLanguageOf({ language: "arabic" }), "ar");
  assert.equal(snapshotModule.siteLanguageOf({ language: "english" }), "en");
});

test("share ids are short, random and free of look-alike characters", () => {
  const ids = new Set(Array.from({ length: 500 }, () => snapshotModule.createShareId()));

  assert.equal(ids.size, 500);
  for (const id of ids) {
    assert.equal(snapshotModule.isShareId(id), true, id);
    assert.doesNotMatch(id, /[0O1lI]/);
  }

  assert.equal(snapshotModule.isShareId("short"), false);
  assert.equal(snapshotModule.isShareId("../../etc/x"), false);
  assert.equal(snapshotModule.isShareId("Ab3dEf7hJ0"), false);
});

test("answers without citations or sources are not indexed", () => {
  const snapshot = snapshotModule.snapshotFromRetrieval(retrieval(), "english");

  assert.equal(snapshotModule.isIndexableSharedAnswer(snapshot), true);
  assert.equal(snapshotModule.isIndexableSharedAnswer({ ...snapshot, citations: [] }), false);
  assert.equal(snapshotModule.isIndexableSharedAnswer({ ...snapshot, records: [] }), false);
});

test("shared answer pages are web-only and stay out of the sitemap", () => {
  for (const page of ["src/app/(ar)/a/[id]/page.ts", "src/app/en/a/[id]/page.ts"]) {
    assert.ok(fs.existsSync(path.join(process.cwd(), page)), `${page} exists`);
    // The mobile export only builds .tsx pages (pageExtensions in next.config.ts).
    assert.equal(fs.existsSync(path.join(process.cwd(), `${page}x`)), false);
  }

  const nextConfig = fs.readFileSync(path.join(process.cwd(), "next.config.ts"), "utf8");
  assert.match(nextConfig, /pageExtensions: \["tsx"\]/);

  const site = fs.readFileSync(path.join(process.cwd(), "src/lib/site.ts"), "utf8");
  assert.doesNotMatch(site.match(/publicRoutes = \[[^\]]*\]/)[0], /\/a\b/);
});
