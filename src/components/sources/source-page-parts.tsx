import type { Metadata } from "next";
import Link from "next/link";

import { sourceCopy } from "@/components/sources/source-copy";
import type { Language } from "@/lib/i18n";
import { languageAlternates, localizedPath } from "@/lib/site";

export function sourcePageMetadata(path: string, language: Language, title: string, description: string): Metadata {
  const alternates = languageAlternates(path, language);

  return {
    title,
    description,
    alternates,
    openGraph: { title, description, url: alternates.canonical, type: "article" },
    twitter: { title, description },
  };
}

type PagerLink = { href: string; label: string } | null;

/** Previous / next links. Arrows follow reading direction, so they flip with the page language. */
export function SourcePager({ previous, next }: { previous: PagerLink; next: PagerLink }) {
  if (!previous && !next) {
    return null;
  }

  return (
    <nav className="source-pager">
      {previous ? (
        <Link className="source-pager-link" href={previous.href} rel="prev">
          <span aria-hidden="true" className="source-pager-arrow">
            ←
          </span>
          {previous.label}
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link className="source-pager-link" data-direction="next" href={next.href} rel="next">
          {next.label}
          <span aria-hidden="true" className="source-pager-arrow">
            →
          </span>
        </Link>
      ) : null}
    </nav>
  );
}

export function AskSanad({ language }: { language: Language }) {
  const copy = sourceCopy[language];

  return (
    <aside className="source-ask">
      <h2 className="source-ask-title">{copy.askTitle}</h2>
      <p className="source-ask-text">{copy.askText}</p>
      <div className="source-ask-actions">
        <Link className="source-ask-button" href={localizedPath("/", language)}>
          {copy.askButton}
        </Link>
        <Link className="source-ask-link" href={localizedPath("/source-policy", language)}>
          {copy.sourcePolicy}
        </Link>
      </div>
    </aside>
  );
}

export function SourceCrumb({ href, label }: { href: string; label: string }) {
  return (
    <Link className="source-crumb" href={href}>
      {label}
    </Link>
  );
}
