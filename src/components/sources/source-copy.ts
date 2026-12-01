import type { Language } from "@/lib/i18n";

// Copy for the public Quran and hadith pages. These are server-rendered, so they read
// this table directly instead of the client-side i18n context.
export const sourceCopy = {
  ar: {
    quranKicker: "القرآن الكريم",
    quranIndexTitle: "سور القرآن الكريم",
    quranIndexIntro: "اختر سورة لقراءة آياتها، ثم افتح أي آية لترى نصها مع التفسير الميسر والمختصر في التفسير.",
    surah: "سورة",
    ayah: "الآية",
    ayahs: "آية",
    ayahCount: (count: number) => `${count} آية`,
    surahTitle: (name: string) => `سورة ${name}`,
    ayahTitle: (name: string, ayah: number) => `سورة ${name} - الآية ${ayah}`,
    surahIntro: (revelation: string, count: number) => `سورة ${revelation}، عدد آياتها ${count}. افتح أي آية لترى تفسيرها.`,
    moyassar: "التفسير الميسر",
    mukhtasarAr: "المختصر في التفسير",
    mukhtasarEn: "المختصر في التفسير (بالإنجليزية)",
    previousAyah: "الآية السابقة",
    nextAyah: "الآية التالية",
    previousSurah: "السورة السابقة",
    nextSurah: "السورة التالية",
    backToSurah: (name: string) => `كل آيات سورة ${name}`,
    allSurahs: "كل السور",
    hadithKicker: "كتب الحديث",
    hadithIndexTitle: "كتب الحديث الستة",
    hadithIndexIntro: "نصوص الأحاديث بالعربية مع ترجمتها الإنجليزية، ودرجة الحديث حيث تسجلها مجموعة البيانات مع اسم من حكم بها.",
    hadithCount: (count: string) => `${count} حديث`,
    collectionIntro: (count: string) => `${count} حديث مرتبة بترقيم موقع sunnah.com. اختر رقمًا لقراءة الحديث.`,
    hadithTitle: (collection: string, number: string) => `${collection} ${number}`,
    numbersRange: (from: string, to: string) => `الأحاديث ${from}–${to}`,
    previousHadith: "الحديث السابق",
    nextHadith: "الحديث التالي",
    previousPage: "الصفحة السابقة",
    nextPage: "الصفحة التالية",
    allCollections: "كل كتب الحديث",
    backToCollection: (name: string) => `كل أحاديث ${name}`,
    arabicText: "النص العربي",
    englishText: "الترجمة الإنجليزية",
    chapter: "الباب",
    grade: "الدرجة",
    noGrade: "لا تسجل مجموعة البيانات درجة لهذا الحديث.",
    gradedBy: (grade: string, grader: string) => `${grade}، بحكم ${grader}`,
    reference: "المرجع",
    sharedNumber: "يندرج تحت هذا الرقم أكثر من رواية في مجموعة البيانات، فتظهر كلها هنا.",
    textUnavailable: "النص غير متوفر في مجموعة البيانات.",
    askTitle: "عندك سؤال عن هذا النص؟",
    askText: "اسأل سند، وسيبحث في القرآن والتفسير والحديث ويجيبك من النصوص التي يجدها، مع مصدر كل نص.",
    askButton: "اسأل سند",
    sourceNote: "النص كما ورد في مصادر سند.",
    sourcePolicy: "عن المصادر",
  },
  en: {
    quranKicker: "The Quran",
    quranIndexTitle: "The surahs of the Quran",
    quranIndexIntro: "Pick a surah to read its verses, then open any verse to see it with Tafsir al-Muyassar and al-Mukhtasar.",
    surah: "Surah",
    ayah: "Verse",
    ayahs: "verses",
    ayahCount: (count: number) => `${count} verses`,
    surahTitle: (name: string) => `Surah ${name}`,
    ayahTitle: (name: string, ayah: number) => `Surah ${name}, verse ${ayah}`,
    surahIntro: (revelation: string, count: number) =>
      `A ${revelation === "مدنية" ? "Madani" : "Makki"} surah of ${count} verses. Open any verse to see its tafsir.`,
    moyassar: "Tafsir al-Muyassar (Arabic)",
    mukhtasarAr: "Al-Mukhtasar fi al-Tafsir (Arabic)",
    mukhtasarEn: "Al-Mukhtasar fi al-Tafsir (English)",
    previousAyah: "Previous verse",
    nextAyah: "Next verse",
    previousSurah: "Previous surah",
    nextSurah: "Next surah",
    backToSurah: (name: string) => `All verses of Surah ${name}`,
    allSurahs: "All surahs",
    hadithKicker: "Hadith collections",
    hadithIndexTitle: "The six major hadith collections",
    hadithIndexIntro:
      "Hadith texts in Arabic with an English translation, and the grade where the dataset records one, with who gave it.",
    hadithCount: (count: string) => `${count} hadith`,
    collectionIntro: (count: string) => `${count} hadith, numbered as on sunnah.com. Pick a number to read the hadith.`,
    hadithTitle: (collection: string, number: string) => `${collection} ${number}`,
    numbersRange: (from: string, to: string) => `Hadith ${from}–${to}`,
    previousHadith: "Previous hadith",
    nextHadith: "Next hadith",
    previousPage: "Previous page",
    nextPage: "Next page",
    allCollections: "All hadith collections",
    backToCollection: (name: string) => `All hadith in ${name}`,
    arabicText: "Arabic text",
    englishText: "English translation",
    chapter: "Chapter",
    grade: "Grade",
    noGrade: "The dataset records no grade for this hadith.",
    gradedBy: (grade: string, grader: string) => `${grade}, graded by ${grader}`,
    reference: "Reference",
    sharedNumber: "The dataset files more than one narration under this number, so all of them are shown here.",
    textUnavailable: "Text not available in the dataset.",
    askTitle: "Have a question about this text?",
    askText: "Ask Sanad. It searches the Quran, tafsir and hadith and answers from the texts it finds, with the source of each one.",
    askButton: "Ask Sanad",
    sourceNote: "The text as stored in Sanad's sources.",
    sourcePolicy: "About the sources",
  },
} as const satisfies Record<Language, Record<string, unknown>>;

export type SourceCopy = (typeof sourceCopy)[Language];

export const numberFormat = new Intl.NumberFormat("en-US");

/** A meta description: the first sentence-ish run of text, cut at a word boundary. */
export function summarize(value: string, limit = 155) {
  const text = value.replace(/\s+/g, " ").trim();

  if (text.length <= limit) {
    return text;
  }

  const cut = text.slice(0, limit);
  const lastSpace = cut.lastIndexOf(" ");

  return `${(lastSpace > limit * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}
