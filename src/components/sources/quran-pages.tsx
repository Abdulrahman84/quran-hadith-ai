import Link from "next/link";
import { notFound } from "next/navigation";

import { InfoHero } from "@/components/info/info-hero";
import { sourceCopy, summarize } from "@/components/sources/source-copy";
import { AskSanad, SourceCrumb, SourcePager, sourcePageMetadata } from "@/components/sources/source-page-parts";
import type { Language } from "@/lib/i18n";
import { getAyah, getSurah, listAyahs, listMukhtasarEnglish, listSurahs, surahCount } from "@/lib/sources/quran";
import { localizedPath } from "@/lib/site";

export const quranPaths = {
  index: "/quran",
  surah: (surah: number) => `/quran/${surah}`,
  ayah: (surah: number, ayah: number) => `/quran/${surah}/${ayah}`,
};

/** Accepts only plain positive integers ("2", not "02" or "2.0"), so each page has one URL. */
export function parsePositiveInteger(value: string) {
  return /^[1-9]\d{0,3}$/.test(value) ? Number(value) : null;
}

function surahName(language: Language, surah: { nameAr: string; nameEn: string }) {
  return language === "ar" ? surah.nameAr : surah.nameEn;
}

// ---- /quran

export function quranIndexMetadata(language: Language) {
  const copy = sourceCopy[language];

  return sourcePageMetadata(quranPaths.index, language, copy.quranIndexTitle, copy.quranIndexIntro);
}

export function QuranIndexPage({ language }: { language: Language }) {
  const copy = sourceCopy[language];

  return (
    <main className="info-page source-page">
      <InfoHero eyebrow={copy.quranKicker} intro={copy.quranIndexIntro} title={copy.quranIndexTitle} />
      <ol className="surah-grid">
        {listSurahs().map((surah) => (
          <li key={surah.number}>
            <Link className="surah-card" href={localizedPath(quranPaths.surah(surah.number), language)}>
              <span className="surah-number">{surah.number}</span>
              <span className="surah-card-body">
                <span className="surah-card-name" dir="rtl" lang="ar">
                  {surah.nameAr}
                </span>
                <span className="surah-card-meta">
                  {language === "en" ? `${surah.nameEn} · ` : ""}
                  {copy.ayahCount(surah.ayahCount)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}

// ---- /quran/[surah]

function surahFromParam(value: string) {
  const number = parsePositiveInteger(value);

  return number ? getSurah(number) : null;
}

export function surahMetadata(params: { surah: string }, language: Language) {
  const surah = surahFromParam(params.surah);

  if (!surah) {
    return {};
  }

  const copy = sourceCopy[language];
  const firstAyah = listAyahs(surah.number)[0]?.text ?? "";
  const title = language === "ar" ? copy.surahTitle(surah.nameAr) : `${copy.surahTitle(surah.nameEn)} (${surah.nameAr})`;

  return sourcePageMetadata(
    quranPaths.surah(surah.number),
    language,
    title,
    summarize(`${copy.surahIntro(surah.revelation, surah.ayahCount)} ${firstAyah}`),
  );
}

export function SurahPage({ params, language }: { params: { surah: string }; language: Language }) {
  const surah = surahFromParam(params.surah);

  if (!surah) {
    notFound();
  }

  const copy = sourceCopy[language];
  const ayahs = listAyahs(surah.number);
  const meanings = language === "en" ? listMukhtasarEnglish(surah.number) : null;
  const previous = getSurah(surah.number - 1);
  const next = getSurah(surah.number + 1);

  return (
    <main className="info-page source-page">
      <SourceCrumb href={localizedPath(quranPaths.index, language)} label={copy.allSurahs} />
      <InfoHero
        eyebrow={copy.quranKicker}
        intro={copy.surahIntro(surah.revelation, surah.ayahCount)}
        title={language === "ar" ? copy.surahTitle(surah.nameAr) : `${copy.surahTitle(surah.nameEn)} · ${surah.nameAr}`}
      />
      <ol className="ayah-list">
        {ayahs.map((ayah) => (
          <li className="ayah-row" key={ayah.ayah}>
            <Link
              aria-label={`${copy.ayah} ${ayah.ayah}`}
              className="ayah-number"
              href={localizedPath(quranPaths.ayah(surah.number, ayah.ayah), language)}
            >
              {ayah.ayah}
            </Link>
            <div className="ayah-row-body">
              <p className="ayah-text" dir="rtl" lang="ar">
                {ayah.text}
              </p>
              {meanings?.get(ayah.ayah) ? (
                <p className="ayah-meaning" dir="ltr" lang="en">
                  {meanings.get(ayah.ayah)}
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
      <SourcePager
        next={next ? { href: localizedPath(quranPaths.surah(next.number), language), label: `${copy.nextSurah}: ${surahName(language, next)}` } : null}
        previous={
          previous
            ? { href: localizedPath(quranPaths.surah(previous.number), language), label: `${copy.previousSurah}: ${surahName(language, previous)}` }
            : null
        }
      />
      <AskSanad language={language} />
    </main>
  );
}

// ---- /quran/[surah]/[ayah]

function ayahFromParams(params: { surah: string; ayah: string }) {
  const surah = surahFromParam(params.surah);
  const ayahNumber = parsePositiveInteger(params.ayah);

  if (!surah || !ayahNumber || ayahNumber > surah.ayahCount) {
    return null;
  }

  const ayah = getAyah(surah.number, ayahNumber);

  return ayah ? { surah, ayah } : null;
}

export function ayahMetadata(params: { surah: string; ayah: string }, language: Language) {
  const found = ayahFromParams(params);

  if (!found) {
    return {};
  }

  const { surah, ayah } = found;
  const copy = sourceCopy[language];
  const reference = `${surah.number}:${ayah.ayah}`;
  const title =
    language === "ar" ? copy.ayahTitle(surah.nameAr, ayah.ayah) : `${copy.ayahTitle(surah.nameEn, ayah.ayah)} (${reference})`;
  const description = language === "en" && ayah.mukhtasarEn ? ayah.mukhtasarEn : `${ayah.text} — ${ayah.moyassar ?? ""}`;

  return sourcePageMetadata(quranPaths.ayah(surah.number, ayah.ayah), language, title, summarize(description));
}

export function AyahPage({ params, language }: { params: { surah: string; ayah: string }; language: Language }) {
  const found = ayahFromParams(params);

  if (!found) {
    notFound();
  }

  const { surah, ayah } = found;
  const copy = sourceCopy[language];
  const name = surahName(language, surah);
  const previous = ayah.ayah > 1 ? quranPaths.ayah(surah.number, ayah.ayah - 1) : null;
  const nextSurah = surah.number < surahCount ? getSurah(surah.number + 1) : null;
  const next =
    ayah.ayah < surah.ayahCount ? quranPaths.ayah(surah.number, ayah.ayah + 1) : nextSurah ? quranPaths.ayah(nextSurah.number, 1) : null;
  const tafsir =
    language === "en"
      ? [
          { title: copy.mukhtasarEn, text: ayah.mukhtasarEn, dir: "ltr" as const },
          { title: copy.moyassar, text: ayah.moyassar, dir: "rtl" as const },
        ]
      : [
          { title: copy.moyassar, text: ayah.moyassar, dir: "rtl" as const },
          { title: copy.mukhtasarAr, text: ayah.mukhtasarAr, dir: "rtl" as const },
        ];

  return (
    <main className="info-page source-page">
      <SourceCrumb href={localizedPath(quranPaths.surah(surah.number), language)} label={copy.backToSurah(name)} />
      <InfoHero
        eyebrow={`${copy.quranKicker} · ${surah.number}:${ayah.ayah}`}
        intro={copy.sourceNote}
        title={copy.ayahTitle(name, ayah.ayah)}
      />
      <blockquote className="ayah-feature" dir="rtl" lang="ar">
        <p>{ayah.text}</p>
        <footer>
          ﴿{surah.nameAr} {ayah.ayah}﴾
        </footer>
      </blockquote>
      {tafsir
        .filter((entry) => entry.text)
        .map((entry) => (
          <section className="info-section" key={entry.title}>
            <h2 className="info-section-title">{entry.title}</h2>
            <p className="source-body-text" dir={entry.dir} lang={entry.dir === "rtl" ? "ar" : "en"}>
              {entry.text}
            </p>
          </section>
        ))}
      <SourcePager
        next={next ? { href: localizedPath(next, language), label: copy.nextAyah } : null}
        previous={previous ? { href: localizedPath(previous, language), label: copy.previousAyah } : null}
      />
      <AskSanad language={language} />
    </main>
  );
}

export function quranSitemapPaths() {
  return [
    quranPaths.index,
    ...listSurahs().flatMap((surah) => [
      quranPaths.surah(surah.number),
      ...Array.from({ length: surah.ayahCount }, (_, index) => quranPaths.ayah(surah.number, index + 1)),
    ]),
  ];
}

