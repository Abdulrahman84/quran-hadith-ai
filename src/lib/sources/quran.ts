import "server-only";

import { quranDatabase } from "@/lib/sources/source-db";
import { englishSurahNames } from "@/lib/sources/surah-names";

export const surahCount = 114;

export type Surah = {
  number: number;
  nameAr: string;
  nameEn: string;
  ayahCount: number;
  /** "مكية" or "مدنية", as the dataset records it. */
  revelation: string;
};

export type Ayah = {
  surah: number;
  ayah: number;
  text: string;
};

export type AyahDetail = Ayah & {
  moyassar: string | null;
  mukhtasarAr: string | null;
  mukhtasarEn: string | null;
};

type SurahRow = { surahNo: number; surahName: string; ayahCount: number; makkiMadani: string };

let surahCache: Surah[] | null = null;

export function listSurahs(): Surah[] {
  if (!surahCache) {
    const rows = quranDatabase()
      .prepare("SELECT surahNo, surahName, ayahCount, makkiMadani FROM surah_stats ORDER BY surahNo")
      .all() as SurahRow[];

    surahCache = rows.map((row) => ({
      number: row.surahNo,
      nameAr: row.surahName,
      nameEn: englishSurahNames[row.surahNo] ?? `Surah ${row.surahNo}`,
      ayahCount: row.ayahCount,
      revelation: row.makkiMadani,
    }));
  }

  return surahCache;
}

export function getSurah(number: number): Surah | null {
  return listSurahs().find((surah) => surah.number === number) ?? null;
}

export function listAyahs(surah: number): Ayah[] {
  const rows = quranDatabase()
    .prepare("SELECT surahNo, ayahNo, text_original FROM ayah_fts WHERE surahNo = ? ORDER BY ayahNo")
    .all(surah) as Array<{ surahNo: number; ayahNo: number; text_original: string }>;

  return rows.map((row) => ({ surah: Number(row.surahNo), ayah: Number(row.ayahNo), text: row.text_original }));
}

/** The English Mukhtasar for every ayah of a surah, keyed by ayah number. */
export function listMukhtasarEnglish(surah: number): Map<number, string> {
  const rows = quranDatabase()
    .prepare("SELECT ayahNo, Mukhtasaren FROM QuranTafseer WHERE surahNo = ?")
    .all(surah) as Array<{ ayahNo: number; Mukhtasaren: string | null }>;

  return new Map(rows.filter((row) => row.Mukhtasaren).map((row) => [Number(row.ayahNo), cleanText(row.Mukhtasaren!)]));
}

export function getAyah(surah: number, ayah: number): AyahDetail | null {
  const database = quranDatabase();
  const row = database
    .prepare("SELECT text_original FROM ayah_fts WHERE surahNo = ? AND ayahNo = ?")
    .get(surah, ayah) as { text_original: string } | undefined;

  if (!row) {
    return null;
  }

  const moyassar = database.prepare("SELECT tafsir FROM tafsir_moyassar WHERE sura = ? AND aya = ?").get(surah, ayah) as
    | { tafsir: string | null }
    | undefined;
  const mukhtasar = database
    .prepare("SELECT Mukhtasarar, Mukhtasaren FROM QuranTafseer WHERE surahNo = ? AND ayahNo = ?")
    .get(surah, ayah) as { Mukhtasarar: string | null; Mukhtasaren: string | null } | undefined;

  return {
    surah,
    ayah,
    text: row.text_original,
    moyassar: moyassar?.tafsir ? cleanText(moyassar.tafsir) : null,
    mukhtasarAr: mukhtasar?.Mukhtasarar ? cleanText(mukhtasar.Mukhtasarar) : null,
    mukhtasarEn: mukhtasar?.Mukhtasaren ? cleanText(mukhtasar.Mukhtasaren) : null,
  };
}

function cleanText(value: string) {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    // The Mukhtasar wraps the Quranic words it explains in underscores.
    .replace(/_([^_\n]+)_/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
