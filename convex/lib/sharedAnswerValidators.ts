import { v } from "convex/values";

const nullableString = v.union(v.string(), v.null());
const nullableNumber = v.union(v.number(), v.null());

// Mirrors SourceRecord in src/lib/retrieval/types.ts, so a shared answer page
// renders its sources with the same cards as the live search.
export const sharedSourceRecord = v.object({
  id: v.string(),
  sourceKind: v.union(v.literal("quran"), v.literal("tafsir"), v.literal("hadith")),
  collection: v.string(),
  displayName: v.string(),
  reference: v.string(),
  book: nullableString,
  chapter: nullableString,
  hadithNumber: nullableString,
  surahNumber: nullableNumber,
  surahName: nullableString,
  ayahNumber: nullableNumber,
  verseKey: nullableString,
  translationEdition: nullableString,
  tafsirSource: nullableString,
  arabicText: v.string(),
  englishText: nullableString,
  tafsirText: nullableString,
  grade: v.union(
    v.object({
      value: v.string(),
      source: v.string(),
      sourceReference: v.string(),
      provenanceNotes: v.array(v.string()),
    }),
    v.null(),
  ),
  sourceDataset: v.string(),
  sourceReference: v.string(),
  provenanceNotes: v.array(v.string()),
  snippet: nullableString,
  rank: nullableNumber,
});

export const sharedAnswerSnapshotFields = {
  question: v.string(),
  language: v.union(v.literal("arabic"), v.literal("english")),
  answerText: v.string(),
  citations: v.array(v.string()),
  records: v.array(sharedSourceRecord),
};
