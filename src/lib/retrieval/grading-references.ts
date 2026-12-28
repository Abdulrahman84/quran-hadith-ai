import { readFile } from "node:fs/promises";

import { completeLlmText } from "../llm/provider";
import { normalizeArabic, tokenize } from "../text/arabic";
import { gradingReferenceBook, gradingReferenceNumber } from "./grading-reference-books";
import type { RetrievalLanguage, RetrievalWarning, SourceRecord } from "./types";

/**
 * Grading references: classical books that list sayings circulated as hadith and give the
 * author's verdict on each (built by scripts/build-grading-references.mjs). They let Sanad say how
 * a well-known but weak or fabricated saying is graded, citing the scholar, book, entry and page,
 * instead of only saying that the six collections don't contain it.
 *
 * A model turns the question into the saying's Arabic wording, but only to search with: the verdict
 * shown is always the text of the matched entry, never the model's.
 */

type IndexSource = { id: string; uri: string; repo: string; commit: string; filePath: string };

type IndexEntry = {
  id: string;
  sourceId: string;
  number: string;
  chapter: string | null;
  headword: string;
  text: string;
  volume: number | null;
  page: number | null;
};

type GradingIndex = { license: string; sources: IndexSource[]; entries: IndexEntry[] };

type PreparedEntry = IndexEntry & { tokens: Set<string> };

type PreparedIndex = { license: string; sources: Map<string, IndexSource>; entries: PreparedEntry[] };

export type GradingReferenceSearch = {
  records: SourceRecord[];
  warnings: RetrievalWarning[];
  provenanceNotes: string[];
};

const MAX_RECORDS = 3;
const MIN_SCORE = 0.7;
// Words that name the saying's source or ask about it, not words of the saying itself.
const ignoredTokens = new Set([
  "حديث", "صلي", "عليه", "وسلم", "رسول", "النبي", "قال",
  "هل", "ما", "صحيح", "صحه", "درجه", "حكم", "ثابت",
]);

let indexPromise: Promise<PreparedIndex | null> | null = null;
let indexPath: string | null = null;

/** The same word with or without the article or a joined preposition counts as a match. */
function stem(token: string) {
  return token.replace(/^(?:وال|فال|بال|كال|لل|ال)(?=..)/, "");
}

export function gradingTokens(value: string) {
  return tokenize(normalizeArabic(value))
    .filter((token) => /[؀-ۿ]/.test(token) && !ignoredTokens.has(token))
    .map(stem);
}

function prepare(index: GradingIndex): PreparedIndex {
  return {
    license: index.license,
    sources: new Map(index.sources.map((source) => [source.id, source])),
    entries: index.entries.map((entry) => ({ ...entry, tokens: new Set(gradingTokens(entry.headword)) })),
  };
}

async function loadIndex(path: string): Promise<PreparedIndex | null> {
  if (indexPath !== path || !indexPromise) {
    indexPath = path;
    indexPromise = readFile(path, "utf8").then((text) => prepare(JSON.parse(text) as GradingIndex));
  }

  return indexPromise;
}

/** Most of the saying must appear in the entry's headword, and most of the headword in the saying. */
export function matchScore(wordingTokens: string[], entryTokens: Set<string>) {
  const wording = [...new Set(wordingTokens)];

  if (wording.length === 0 || entryTokens.size === 0) {
    return 0;
  }

  const matched = wording.filter((token) => entryTokens.has(token)).length;

  // One word is a topic, not a saying.
  if (matched < Math.min(3, Math.max(2, wording.length))) {
    return 0;
  }

  const recall = matched / wording.length;
  const precision = matched / entryTokens.size;
  return 0.7 * recall + 0.3 * precision;
}

export function findGradingEntries(entries: PreparedEntry[], wordings: string[]) {
  const best = new Map<string, { entry: PreparedEntry; score: number }>();

  for (const wording of wordings) {
    const tokens = gradingTokens(wording);

    for (const entry of entries) {
      const score = matchScore(tokens, entry.tokens);
      const current = best.get(entry.id);

      if (score >= MIN_SCORE && (!current || score > current.score)) {
        best.set(entry.id, { entry, score });
      }
    }
  }

  // The best entry from each book first, so one saying is shown as each scholar graded it.
  const ranked = [...best.values()].sort((left, right) => right.score - left.score);
  const firstPerBook = new Map<string, { entry: PreparedEntry; score: number }>();
  for (const hit of ranked) {
    if (!firstPerBook.has(hit.entry.sourceId)) firstPerBook.set(hit.entry.sourceId, hit);
  }

  return [...firstPerBook.values()].slice(0, MAX_RECORDS);
}

function sourceUrl(source: IndexSource | undefined) {
  return source ? `https://github.com/OpenITI/${source.repo}/blob/${source.commit}/${source.filePath}` : "OpenITI";
}

function toRecord(entry: IndexEntry, rank: number, index: PreparedIndex, language: RetrievalLanguage): SourceRecord {
  const book = gradingReferenceBook(entry.sourceId);
  const source = index.sources.get(entry.sourceId);
  const ar = language === "arabic";

  return {
    id: `grading:${entry.id}`,
    sourceKind: "grading",
    collection: entry.sourceId,
    displayName: book ? (ar ? `${book.authorAr}، ${book.titleAr}` : `${book.authorEn}, ${book.titleEn}`) : entry.sourceId,
    reference: gradingReferenceNumber(entry.number, entry.page, ar ? "ar" : "en"),
    book: book ? (ar ? book.titleAr : book.titleEn) : null,
    chapter: entry.chapter,
    hadithNumber: null,
    surahNumber: null,
    surahName: null,
    ayahNumber: null,
    verseKey: null,
    translationEdition: null,
    tafsirSource: null,
    arabicText: entry.text,
    englishText: null,
    tafsirText: null,
    grade: null,
    sourceDataset: "OpenITI",
    sourceReference: sourceUrl(source),
    provenanceNotes: [
      book ? `${book.authorEn} (d. ${book.diedHijri} AH), ${book.titleEn}, entry ${entry.number}${entry.page ? `, page ${entry.page}` : ""}.` : "",
      source ? `OpenITI text ${source.uri} at commit ${source.commit.slice(0, 7)}; ${index.license}.` : index.license,
    ].filter(Boolean),
    snippet: entry.headword,
    rank,
  };
}

const plannerPrompt = [
  "You help search classical books that grade sayings commonly attributed to the Prophet ﷺ.",
  "If the question asks about one specific saying (quotes it, half-remembers it, describes it, or asks whether it is authentic), return the Arabic wording under which that saying is commonly circulated.",
  "If the question is about a topic in general and not one specific saying, return an empty list.",
  "Never judge authenticity and never add a grade, source or explanation. Arabic letters only, no diacritics.",
  'Return only JSON: {"wordings": ["..."]} with at most two wordings.',
  'Example: "the hadith about seeking knowledge even in China" → {"wordings": ["اطلبوا العلم ولو بالصين"]}',
  'Example: "what does Islam say about patience" → {"wordings": []}',
].join("\n");

function parseWordings(text: string) {
  const match = text.replace(/```(?:json)?/gi, "").match(/\{[\s\S]*\}/);

  if (!match) {
    return [];
  }

  try {
    const value = (JSON.parse(match[0]) as { wordings?: unknown }).wordings;
    return Array.isArray(value)
      ? value
          .filter((wording): wording is string => typeof wording === "string")
          .map((wording) => wording.trim())
          .filter((wording) => /[؀-ۿ]/.test(wording) && !/[A-Za-z]/.test(wording) && wording.length <= 160)
          .slice(0, 2)
      : [];
  } catch {
    return [];
  }
}

export async function planSayingWordings(query: string): Promise<{ wordings: string[]; warning: string | null }> {
  const completion = await completeLlmText({
    task: "hadith-query-planner",
    json: true,
    maxTokens: 120,
    temperature: 0,
    messages: [
      { role: "system", content: plannerPrompt },
      { role: "user", content: `Question:\n${query}` },
    ],
  });

  if (completion.status !== "ok") {
    return { wordings: [], warning: completion.error };
  }

  return { wordings: parseWordings(completion.text), warning: null };
}

/**
 * Searches the grading references for the saying the question is about. Returns nothing when the
 * index isn't configured (GRADING_REFERENCES_PATH), so the rest of the search is unaffected.
 */
export async function searchGradingReferences(
  query: string,
  language: RetrievalLanguage,
  env: NodeJS.ProcessEnv = process.env,
): Promise<GradingReferenceSearch> {
  const path = env.GRADING_REFERENCES_PATH?.trim();

  if (!path) {
    return { records: [], warnings: [], provenanceNotes: [] };
  }

  try {
    const [index, plan] = await Promise.all([loadIndex(path), planSayingWordings(query)]);
    // An Arabic question may quote the saying itself. A two-word topic such as «بر الوالدين» is not
    // a quote, though, and would match any saying that starts with it.
    const quotesSaying = language === "arabic" && gradingTokens(query).length >= 3;
    const wordings = quotesSaying ? [query, ...plan.wordings] : plan.wordings;
    const hits = index && wordings.length > 0 ? findGradingEntries(index.entries, wordings) : [];

    return {
      records: index ? hits.map((hit, rank) => toRecord(hit.entry, rank + 1, index, language)) : [],
      warnings: [],
      provenanceNotes: [
        `Grading references: ${hits.length} matched for ${wordings.length ? wordings.map((w) => `«${w}»`).join(", ") : "no specific saying"}.`,
        ...(plan.warning ? [`Grading reference planner warning: ${plan.warning}`] : []),
      ],
    };
  } catch (error) {
    indexPromise = null;
    return {
      records: [],
      warnings: [],
      provenanceNotes: [`Grading references unavailable: ${error instanceof Error ? error.message : "unknown error"}.`],
    };
  }
}
