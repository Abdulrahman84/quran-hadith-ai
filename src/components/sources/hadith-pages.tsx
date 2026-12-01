import Link from "next/link";
import { notFound } from "next/navigation";

import { InfoHero } from "@/components/info/info-hero";
import { numberFormat, sourceCopy, summarize } from "@/components/sources/source-copy";
import { AskSanad, SourceCrumb, SourcePager, sourcePageMetadata } from "@/components/sources/source-page-parts";
import type { Language } from "@/lib/i18n";
import { formatHadithGrade, formatHadithGradeSource } from "@/lib/retrieval/source-display";
import {
  getHadiths,
  hadithCollectionFromSlug,
  listHadithCollections,
  listHadithNumbers,
  neighbourNumbers,
  type HadithCollection,
} from "@/lib/sources/hadith";
import { localizedPath } from "@/lib/site";

export const hadithPaths = {
  index: "/hadith",
  collection: (slug: string, page = 1) => (page > 1 ? `/hadith/${slug}?page=${page}` : `/hadith/${slug}`),
  hadith: (slug: string, number: string) => `/hadith/${slug}/${number}`,
};

/** Numbers listed per collection page. */
export const hadithPageSize = 300;

function collectionName(language: Language, collection: HadithCollection) {
  return language === "ar" ? collection.nameAr : collection.nameEn;
}

// ---- /hadith

export function hadithIndexMetadata(language: Language) {
  const copy = sourceCopy[language];

  return sourcePageMetadata(hadithPaths.index, language, copy.hadithIndexTitle, copy.hadithIndexIntro);
}

export function HadithIndexPage({ language }: { language: Language }) {
  const copy = sourceCopy[language];

  return (
    <main className="info-page source-page">
      <InfoHero eyebrow={copy.hadithKicker} intro={copy.hadithIndexIntro} title={copy.hadithIndexTitle} />
      <ul className="collection-list">
        {listHadithCollections().map((collection) => (
          <li key={collection.slug}>
            <Link className="collection-card" href={localizedPath(hadithPaths.collection(collection.slug), language)}>
              <span className="collection-card-name">{collectionName(language, collection)}</span>
              <span className="collection-card-meta">
                {language === "en" ? (
                  <span dir="rtl" lang="ar">
                    {collection.nameAr}
                    {" · "}
                  </span>
                ) : null}
                {copy.hadithCount(numberFormat.format(collection.count))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

// ---- /hadith/[collection]

function collectionPage(page: string | string[] | undefined, total: number) {
  const pageCount = Math.max(1, Math.ceil(total / hadithPageSize));
  const value = typeof page === "string" && /^[1-9]\d{0,3}$/.test(page) ? Number(page) : 1;

  return { page: Math.min(value, pageCount), pageCount };
}

export function collectionMetadata(params: { collection: string }, language: Language) {
  const collection = hadithCollectionFromSlug(params.collection);

  if (!collection) {
    return {};
  }

  const copy = sourceCopy[language];
  const name = collectionName(language, collection);

  return sourcePageMetadata(
    hadithPaths.collection(collection.slug),
    language,
    language === "en" ? `${name} (${collection.nameAr})` : name,
    copy.collectionIntro(numberFormat.format(collection.count)),
  );
}

export function CollectionPage({
  params,
  searchParams,
  language,
}: {
  params: { collection: string };
  searchParams: { page?: string | string[] };
  language: Language;
}) {
  const collection = hadithCollectionFromSlug(params.collection);

  if (!collection) {
    notFound();
  }

  const copy = sourceCopy[language];
  const numbers = listHadithNumbers(collection);
  const { page, pageCount } = collectionPage(searchParams.page, numbers.length);
  const shown = numbers.slice((page - 1) * hadithPageSize, page * hadithPageSize);

  return (
    <main className="info-page source-page">
      <SourceCrumb href={localizedPath(hadithPaths.index, language)} label={copy.allCollections} />
      <InfoHero
        eyebrow={copy.hadithKicker}
        intro={copy.collectionIntro(numberFormat.format(collection.count))}
        title={collectionName(language, collection)}
      />
      <h2 className="source-range-title">{copy.numbersRange(shown[0] ?? "", shown.at(-1) ?? "")}</h2>
      <ul className="hadith-number-grid">
        {shown.map((number) => (
          <li key={number}>
            <Link className="hadith-number-link" href={localizedPath(hadithPaths.hadith(collection.slug, number), language)}>
              {number}
            </Link>
          </li>
        ))}
      </ul>
      <SourcePager
        next={page < pageCount ? { href: localizedPath(hadithPaths.collection(collection.slug, page + 1), language), label: copy.nextPage } : null}
        previous={
          page > 1 ? { href: localizedPath(hadithPaths.collection(collection.slug, page - 1), language), label: copy.previousPage } : null
        }
      />
    </main>
  );
}

// ---- /hadith/[collection]/[number]

function hadithFromParams(params: { collection: string; number: string }) {
  const collection = hadithCollectionFromSlug(params.collection);

  if (!collection) {
    return null;
  }

  const number = decodeURIComponent(params.number);
  const hadiths = getHadiths(collection, number);

  return hadiths.length > 0 ? { collection, number, hadiths } : null;
}

export function hadithMetadata(params: { collection: string; number: string }, language: Language) {
  const found = hadithFromParams(params);

  if (!found) {
    return {};
  }

  const { collection, number, hadiths } = found;
  const copy = sourceCopy[language];
  const [first] = hadiths;
  const text = (language === "en" ? first.english ?? first.arabic : first.arabic ?? first.english) ?? "";

  return sourcePageMetadata(
    hadithPaths.hadith(collection.slug, number),
    language,
    copy.hadithTitle(collectionName(language, collection), number),
    summarize(text),
  );
}

export function HadithPage({ params, language }: { params: { collection: string; number: string }; language: Language }) {
  const found = hadithFromParams(params);

  if (!found) {
    notFound();
  }

  const { collection, number, hadiths } = found;
  const copy = sourceCopy[language];
  const name = collectionName(language, collection);
  const { previous, next } = neighbourNumbers(collection, number);

  return (
    <main className="info-page source-page">
      <SourceCrumb href={localizedPath(hadithPaths.collection(collection.slug), language)} label={copy.backToCollection(name)} />
      <InfoHero eyebrow={copy.hadithKicker} intro={copy.sourceNote} title={copy.hadithTitle(name, number)} />
      {hadiths.length > 1 ? <p className="source-note">{copy.sharedNumber}</p> : null}
      {hadiths.map((hadith) => (
        <article className="hadith-entry" key={hadith.datasetReference}>
          {language === "en" && hadith.chapter ? (
            <p className="hadith-chapter">
              {copy.chapter}: {hadith.chapter}
            </p>
          ) : null}
          <section className="hadith-text-block">
            <h2 className="hadith-text-label">{copy.arabicText}</h2>
            <p className="hadith-arabic" dir="rtl" lang="ar">
              {hadith.arabic ?? copy.textUnavailable}
            </p>
          </section>
          <section className="hadith-text-block">
            <h2 className="hadith-text-label">{copy.englishText}</h2>
            <p className="hadith-english" dir="ltr" lang="en">
              {hadith.english ?? copy.textUnavailable}
            </p>
          </section>
          <dl className="hadith-facts">
            <div>
              <dt>{copy.grade}</dt>
              <dd>
                {hadith.grades.length > 0
                  ? hadith.grades.map((grade) => (
                      <span className="hadith-grade" key={`${grade.grade}-${grade.grader}`}>
                        {copy.gradedBy(formatHadithGrade(grade.grade, language), formatHadithGradeSource(grade.grader, language))}
                      </span>
                    ))
                  : copy.noGrade}
              </dd>
            </div>
            <div>
              <dt>{copy.reference}</dt>
              <dd>
                <a className="info-credit-link" dir="ltr" href={hadith.sourceUrl} rel="noopener noreferrer" target="_blank">
                  {hadith.sourceUrl.replace(/^https:\/\//, "")}
                </a>
              </dd>
            </div>
          </dl>
        </article>
      ))}
      <SourcePager
        next={next ? { href: localizedPath(hadithPaths.hadith(collection.slug, next), language), label: copy.nextHadith } : null}
        previous={previous ? { href: localizedPath(hadithPaths.hadith(collection.slug, previous), language), label: copy.previousHadith } : null}
      />
      <AskSanad language={language} />
    </main>
  );
}

export function hadithSitemapPaths() {
  return [
    hadithPaths.index,
    ...listHadithCollections().flatMap((collection) => [
      hadithPaths.collection(collection.slug),
      ...listHadithNumbers(collection).map((number) => hadithPaths.hadith(collection.slug, number)),
    ]),
  ];
}
