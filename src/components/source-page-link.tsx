import Link from "next/link";

import type { Language, TranslationKey } from "@/lib/i18n";
import { isNativeApp } from "@/lib/native-app";
import type { SourceRecord } from "@/lib/retrieval/types";
import { localizedPath, siteUrl } from "@/lib/site";
import { sourcePagePath } from "@/lib/sources/source-paths";

type SourcePageLinkProps = {
  record: SourceRecord;
  language: Language;
  t: (key: TranslationKey) => string;
};

/** Links a cited record to its public page, where the full text, grade and tafsir can be checked. */
export function SourcePageLink({ record, language, t }: SourcePageLinkProps) {
  const path = sourcePagePath(record);

  if (!path) {
    return null;
  }

  const href = localizedPath(path, language);
  const label = t(record.sourceKind === "hadith" ? "source.openHadith" : "source.openAyah");

  // The app bundle has no source pages, so it opens them on the website.
  if (isNativeApp) {
    return (
      <a className="source-page-link" href={`${siteUrl}${href}`} rel="noopener noreferrer" target="_blank">
        {label}
      </a>
    );
  }

  return (
    <Link className="source-page-link" href={href} prefetch={false}>
      {label}
    </Link>
  );
}
