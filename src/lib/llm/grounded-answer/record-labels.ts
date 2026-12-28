import { formatSourceRecordTitle } from "@/lib/retrieval/source-display";
import type { RetrievalLanguage, SourceRecord } from "@/lib/retrieval/types";

// One title function for cards, citation chips and the model's citation pack,
// so a book is never named one way on screen and another way in a chip.
function arabicRecordTitle(record: SourceRecord) {
  return formatSourceRecordTitle(record, "ar");
}

export function arabicRecordMetadata(record: SourceRecord) {
  if (record.sourceKind === "grading") {
    return [arabicRecordTitle(record), "النوع: حكم أحد علماء الحديث على قول مشتهر", `المصدر: ${record.sourceReference}`];
  }

  if (record.sourceKind === "hadith") {
    return [
      arabicRecordTitle(record),
      record.book ? `الكتاب: ${record.book}` : null,
      record.chapter ? `الباب: ${record.chapter}` : null,
      record.grade?.value ? `الدرجة: ${record.grade.value}` : "الدرجة: غير متاحة",
      `المصدر: ${record.sourceReference}`,
    ];
  }

  return [
    arabicRecordTitle(record),
    record.sourceKind === "tafsir" ? "النوع: تفسير" : "النوع: قرآن",
  ];
}

export function citationLabels(records: SourceRecord[], language: RetrievalLanguage) {
  return records.map((record, index) => {
    const title = language === "arabic" ? arabicRecordTitle(record) : `${record.displayName} ${record.reference}`.trim();

    return `[${index + 1}] ${title}`;
  });
}

export function citationLabelsForText(records: SourceRecord[], language: RetrievalLanguage, text: string) {
  const allLabels = citationLabels(records, language);
  const usedIndexes = [...text.matchAll(/\[(\d+)\]/g)]
    .map((match) => Number.parseInt(match[1] || "", 10))
    .filter((index) => Number.isInteger(index) && index >= 1 && index <= records.length);
  const uniqueUsedIndexes = [...new Set(usedIndexes)];

  return uniqueUsedIndexes.map((index) => allLabels[index - 1]).filter((label): label is string => Boolean(label));
}
