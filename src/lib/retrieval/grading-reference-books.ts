/**
 * Classical books that grade sayings commonly attributed to the Prophet ﷺ. Each entry names a
 * circulated saying and the author's verdict on it. The texts come from the OpenITI corpus
 * (CC BY-NC-SA 4.0); scripts/build-grading-references.mjs splits them into one record per entry.
 * Kept free of file access so cards and citation labels can use it in the browser.
 */
export type GradingReferenceBook = {
  id: string;
  titleAr: string;
  titleEn: string;
  authorAr: string;
  authorEn: string;
  diedHijri: number;
};

export const gradingReferenceBooks: GradingReferenceBook[] = [
  {
    id: "maqasid_hasana",
    titleAr: "المقاصد الحسنة",
    titleEn: "al-Maqasid al-Hasana",
    authorAr: "السخاوي",
    authorEn: "al-Sakhawi",
    diedHijri: 902,
  },
  {
    id: "kashf_khafa",
    titleAr: "كشف الخفاء",
    titleEn: "Kashf al-Khafa",
    authorAr: "العجلوني",
    authorEn: "al-Ajluni",
    diedHijri: 1162,
  },
  {
    id: "fawaid_majmua",
    titleAr: "الفوائد المجموعة",
    titleEn: "al-Fawa'id al-Majmu'a",
    authorAr: "الشوكاني",
    authorEn: "al-Shawkani",
    diedHijri: 1250,
  },
];

export function gradingReferenceBook(id: string) {
  return gradingReferenceBooks.find((book) => book.id === id) ?? null;
}

export function gradingReferenceLabel(record: { collection: string; reference: string }, language: "ar" | "en") {
  const book = gradingReferenceBook(record.collection);

  if (!book) {
    return record.reference;
  }

  return language === "ar"
    ? `${book.authorAr}، ${book.titleAr} ${record.reference}`
    : `${book.authorEn}, ${book.titleEn} ${record.reference}`;
}

export function gradingReferenceNumber(entryNumber: string, page: number | null, language: "ar" | "en") {
  if (language === "ar") {
    return page === null ? `رقم ${entryNumber}` : `رقم ${entryNumber}، ص ${page}`;
  }

  return page === null ? `no. ${entryNumber}` : `no. ${entryNumber}, p. ${page}`;
}
