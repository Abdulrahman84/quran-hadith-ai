import type { Language } from "@/lib/i18n";
import type { RetrievalLanguage, RetrievalResponse, SourceGrade, SourceKind, SourceRecord } from "@/lib/retrieval/types";
import { localizedPath, siteUrl } from "@/lib/site";

/**
 * What a shared answer page shows: the question, the checked answer with its
 * citation labels, and the source records exactly as the asker saw them.
 * Nothing about the asker is kept.
 */
export type SharedAnswerSnapshot = {
  question: string;
  language: RetrievalLanguage;
  answerText: string;
  citations: string[];
  records: SourceRecord[];
};

export const maxSharedQuestionLength = 1000;
export const maxSharedAnswerLength = 6000;
export const maxSharedCitations = 60;
export const maxSharedRecords = 60;
/** Keeps a snapshot well under Convex's 1 MiB document limit. */
export const maxSharedSnapshotBytes = 800_000;

const shareIdAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
export const shareIdLength = 10;
const shareIdPattern = new RegExp(`^[${shareIdAlphabet}]{${shareIdLength}}$`);

type UnknownRecord = Record<string, unknown>;

function isObject(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

function isSourceKind(value: unknown): value is SourceKind {
  return value === "quran" || value === "tafsir" || value === "hadith" || value === "grading";
}

function parseGrade(value: unknown): SourceGrade | null | undefined {
  if (value === null) return null;
  if (!isObject(value)) return undefined;

  const { value: gradeValue, source, sourceReference, provenanceNotes } = value;
  if (!isString(gradeValue) || !isString(source) || !isString(sourceReference) || !isStringArray(provenanceNotes)) {
    return undefined;
  }

  return { value: gradeValue, source, sourceReference, provenanceNotes: [...provenanceNotes] };
}

// Copies the known SourceRecord fields in a fixed order, so the same record
// always serializes to the same JSON (the share token signs that JSON).
function parseRecord(value: unknown): SourceRecord | null {
  if (!isObject(value)) return null;

  const grade = parseGrade(value.grade);
  const stringFields = ["id", "collection", "displayName", "reference", "arabicText", "sourceDataset", "sourceReference"] as const;
  const nullableStringFields = [
    "book",
    "chapter",
    "hadithNumber",
    "surahName",
    "verseKey",
    "translationEdition",
    "tafsirSource",
    "englishText",
    "tafsirText",
    "snippet",
  ] as const;
  const nullableNumberFields = ["surahNumber", "ayahNumber", "rank"] as const;

  if (
    grade === undefined ||
    !isSourceKind(value.sourceKind) ||
    !isStringArray(value.provenanceNotes) ||
    !stringFields.every((field) => isString(value[field])) ||
    !nullableStringFields.every((field) => isNullableString(value[field])) ||
    !nullableNumberFields.every((field) => isNullableNumber(value[field]))
  ) {
    return null;
  }

  const field = (name: (typeof stringFields)[number]) => value[name] as string;
  const nullableString = (name: (typeof nullableStringFields)[number]) => value[name] as string | null;
  const nullableNumber = (name: (typeof nullableNumberFields)[number]) => value[name] as number | null;

  return {
    id: field("id"),
    sourceKind: value.sourceKind,
    collection: field("collection"),
    displayName: field("displayName"),
    reference: field("reference"),
    book: nullableString("book"),
    chapter: nullableString("chapter"),
    hadithNumber: nullableString("hadithNumber"),
    surahNumber: nullableNumber("surahNumber"),
    surahName: nullableString("surahName"),
    ayahNumber: nullableNumber("ayahNumber"),
    verseKey: nullableString("verseKey"),
    translationEdition: nullableString("translationEdition"),
    tafsirSource: nullableString("tafsirSource"),
    arabicText: field("arabicText"),
    englishText: nullableString("englishText"),
    tafsirText: nullableString("tafsirText"),
    grade,
    sourceDataset: field("sourceDataset"),
    sourceReference: field("sourceReference"),
    provenanceNotes: [...value.provenanceNotes],
    snippet: nullableString("snippet"),
    rank: nullableNumber("rank"),
  };
}

/**
 * Validates an untrusted snapshot (a share request body, or a search result)
 * and returns a normalized copy with only the known fields, or null.
 */
export function parseSharedAnswerSnapshot(value: unknown): SharedAnswerSnapshot | null {
  if (!isObject(value)) return null;

  const question = isString(value.question) ? value.question.trim() : "";
  const answerText = isString(value.answerText) ? value.answerText.trim() : "";
  const language = value.language;

  if (
    question.length === 0 ||
    question.length > maxSharedQuestionLength ||
    answerText.length === 0 ||
    answerText.length > maxSharedAnswerLength ||
    (language !== "arabic" && language !== "english") ||
    !isStringArray(value.citations) ||
    value.citations.length > maxSharedCitations ||
    !Array.isArray(value.records) ||
    value.records.length > maxSharedRecords
  ) {
    return null;
  }

  const records = value.records.map(parseRecord);
  if (records.some((record) => record === null)) return null;

  const snapshot: SharedAnswerSnapshot = {
    question,
    language,
    answerText,
    citations: [...value.citations],
    records: records as SourceRecord[],
  };

  return new TextEncoder().encode(JSON.stringify(snapshot)).length <= maxSharedSnapshotBytes ? snapshot : null;
}

/** The snapshot of a search result, or null when it has no checked answer to share. */
export function snapshotFromRetrieval(response: RetrievalResponse, language: RetrievalLanguage) {
  if (response.status !== "ok" || response.answer?.status !== "ready" || !response.answer.text) {
    return null;
  }

  return parseSharedAnswerSnapshot({
    question: response.query,
    language,
    answerText: response.answer.text,
    citations: response.answer.citations,
    records: response.records,
  });
}

/**
 * Shared answers with no citations or no sources stay out of search results:
 * there is nothing on the page for a reader to check the answer against.
 */
export function isIndexableSharedAnswer(snapshot: SharedAnswerSnapshot) {
  return snapshot.citations.length > 0 && snapshot.records.length > 0;
}

export function siteLanguageOf(snapshot: Pick<SharedAnswerSnapshot, "language">): Language {
  return snapshot.language === "english" ? "en" : "ar";
}

export function isShareId(value: string) {
  return shareIdPattern.test(value);
}

/** A short random id without look-alike characters (0/O, 1/l/I). */
export function createShareId() {
  const bytes = crypto.getRandomValues(new Uint8Array(shareIdLength * 2));
  let id = "";

  // Rejection sampling keeps every character equally likely.
  const limit = 256 - (256 % shareIdAlphabet.length);
  for (const byte of bytes) {
    if (byte < limit) id += shareIdAlphabet[byte % shareIdAlphabet.length];
    if (id.length === shareIdLength) return id;
  }

  return createShareId();
}

export function sharedAnswerPath(id: string, language: Language) {
  return localizedPath(`/a/${id}`, language);
}

/** Always the public site, so links shared from the mobile apps open on the web. */
export function sharedAnswerUrl(id: string, language: Language) {
  return `${siteUrl}${sharedAnswerPath(id, language)}`;
}
