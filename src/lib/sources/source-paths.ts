import type { SourceRecord } from "@/lib/retrieval/types";

// Paths of the public Quran and hadith pages. Kept free of server-only imports so the
// search results can link each citation to its page.

export const quranPaths = {
  index: "/quran",
  surah: (surah: number) => `/quran/${surah}`,
  ayah: (surah: number, ayah: number) => `/quran/${surah}/${ayah}`,
};

export const hadithPaths = {
  index: "/hadith",
  collection: (slug: string, page = 1) => (page > 1 ? `/hadith/${slug}?page=${page}` : `/hadith/${slug}`),
  hadith: (slug: string, number: string) => `/hadith/${slug}/${number}`,
};

/** The collections that have pages; their URL slugs follow sunnah.com. */
export const hadithPageSlugs = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah"] as const;

const sunnahUrl = /^https:\/\/sunnah\.com\/([a-z]+):([0-9][0-9A-Za-z/-]*)$/;

/** Reads a sunnah.com link as its collection slug and the number used in page URLs ("/" becomes "-"). */
export function parseSunnahUrl(url: string) {
  const match = sunnahUrl.exec(url);

  if (!match) {
    return null;
  }

  return { slug: match[1], number: match[2].replaceAll("/", "-") };
}

/** The page that shows this record's full text, or null when there is none. */
export function sourcePagePath(record: SourceRecord) {
  if (record.sourceKind === "hadith") {
    const sunnah = parseSunnahUrl(record.sourceReference);

    return sunnah && (hadithPageSlugs as readonly string[]).includes(sunnah.slug)
      ? hadithPaths.hadith(sunnah.slug, sunnah.number)
      : null;
  }

  const { surahNumber: surah, ayahNumber: ayah } = record;

  if (surah === null || ayah === null || !Number.isInteger(surah) || !Number.isInteger(ayah)) {
    return null;
  }

  return surah >= 1 && surah <= 114 && ayah >= 1 ? quranPaths.ayah(surah, ayah) : null;
}
