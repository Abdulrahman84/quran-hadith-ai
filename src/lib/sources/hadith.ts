import "server-only";

import { hadithCollections } from "@/lib/retrieval/hadith-collections";
import { hadithDatabase } from "@/lib/sources/source-db";

type CollectionId = (typeof hadithCollections)[number]["id"];

/** URL slugs follow sunnah.com, so `/hadith/bukhari/1` means the same hadith people already cite. */
export const hadithCollectionSlugs: Record<string, CollectionId> = {
  bukhari: "bukhari",
  muslim: "muslim",
  abudawud: "abu_dawud",
  tirmidhi: "tirmidhi",
  nasai: "nasai",
  ibnmajah: "ibn_majah",
};

export type HadithCollection = {
  slug: string;
  id: CollectionId;
  nameAr: string;
  nameEn: string;
  count: number;
};

export type HadithGrade = { grade: string; grader: string };

export type Hadith = {
  /** The dataset's own book:number reference. */
  datasetReference: string;
  chapter: string | null;
  arabic: string | null;
  english: string | null;
  grades: HadithGrade[];
  sourceUrl: string;
};

// Mostly plain numbers ("603", "8a"); a few ranges ("5709-5712", "1697/1698a"), where "/" becomes "-" to fit in a URL.
const sunnahUrl = /^https:\/\/sunnah\.com\/[a-z]+:([0-9][0-9A-Za-z/-]*)$/;

type CollectionIndex = {
  /** sunnah.com numbers in reading order. */
  numbers: string[];
  /** sunnah.com number -> hadith row ids (a few numbers cover more than one row). */
  rows: Map<string, number[]>;
};

const indexes = new Map<CollectionId, CollectionIndex>();

export function hadithCollectionFromSlug(slug: string): HadithCollection | null {
  const id = hadithCollectionSlugs[slug];
  const collection = hadithCollections.find((entry) => entry.id === id);

  if (!id || !collection) {
    return null;
  }

  return { slug, id, nameAr: collection.labelAr, nameEn: collection.labelEn, count: collectionIndex(id).numbers.length };
}

export function listHadithCollections(): HadithCollection[] {
  return Object.keys(hadithCollectionSlugs).map((slug) => hadithCollectionFromSlug(slug)!);
}

export function listHadithNumbers(collection: HadithCollection) {
  return collectionIndex(collection.id).numbers;
}

/** The previous and next sunnah.com numbers, for page-to-page links. */
export function neighbourNumbers(collection: HadithCollection, number: string) {
  const { numbers } = collectionIndex(collection.id);
  const position = numbers.indexOf(number);

  return {
    previous: position > 0 ? numbers[position - 1] : null,
    next: position >= 0 && position < numbers.length - 1 ? numbers[position + 1] : null,
  };
}

/** Every hadith filed under a sunnah.com number; usually one. */
export function getHadiths(collection: HadithCollection, number: string): Hadith[] {
  const rowIds = collectionIndex(collection.id).rows.get(number) ?? [];
  const database = hadithDatabase();
  const hadithQuery = database.prepare(
    `SELECT h.hadith_number, h.source_url_or_reference, ch.title AS chapter
       FROM hadiths h LEFT JOIN chapters ch ON ch.id = h.chapter_id
      WHERE h.id = ?`,
  );
  const textQuery = database.prepare("SELECT language, text FROM hadith_texts WHERE hadith_id = ?");
  const gradeQuery = database.prepare("SELECT grade_value, grader FROM hadith_grades WHERE hadith_id = ? ORDER BY id");

  return rowIds.map((rowId) => {
    const row = hadithQuery.get(rowId) as { hadith_number: string; source_url_or_reference: string; chapter: string | null };
    const texts = textQuery.all(rowId) as Array<{ language: string; text: string }>;
    const grades = gradeQuery.all(rowId) as Array<{ grade_value: string; grader: string }>;

    return {
      datasetReference: row.hadith_number,
      chapter: cleanChapter(row.chapter),
      arabic: texts.find((text) => text.language === "arabic")?.text.trim() ?? null,
      english: texts.find((text) => text.language === "english")?.text.trim() ?? null,
      grades: grades.map((grade) => ({ grade: grade.grade_value, grader: grade.grader })),
      sourceUrl: row.source_url_or_reference,
    };
  });
}

function collectionIndex(id: CollectionId): CollectionIndex {
  let index = indexes.get(id);

  if (!index) {
    const rows = hadithDatabase()
      .prepare(
        `SELECT h.id, h.source_url_or_reference AS url
           FROM hadiths h JOIN collections c ON c.id = h.collection_id
          WHERE c.collection = ?
          ORDER BY h.id`,
      )
      .all(id) as Array<{ id: number; url: string }>;
    const byNumber = new Map<string, number[]>();

    for (const row of rows) {
      const number = sunnahUrl.exec(row.url)?.[1]?.replaceAll("/", "-");

      if (number) {
        byNumber.set(number, [...(byNumber.get(number) ?? []), Number(row.id)]);
      }
    }

    index = { numbers: [...byNumber.keys()].sort(compareHadithNumbers), rows: byNumber };
    indexes.set(id, index);
  }

  return index;
}

/** Numeric order first, then the letter suffix sunnah.com uses for split narrations (8a, 8b). */
export function compareHadithNumbers(left: string, right: string) {
  const leftNumber = Number.parseInt(left, 10);
  const rightNumber = Number.parseInt(right, 10);

  return leftNumber === rightNumber ? left.localeCompare(right) : leftNumber - rightNumber;
}

function cleanChapter(value: string | null) {
  const chapter = value?.replace(/^Chapter:\s*/i, "").trim();

  return chapter || null;
}
