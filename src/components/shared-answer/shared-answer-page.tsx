import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { dictionaries, type Language } from "@/lib/i18n";
import { isIndexableSharedAnswer, sharedAnswerPath, siteLanguageOf, type SharedAnswerSnapshot } from "@/lib/share/snapshot";
import { getSharedAnswer } from "@/lib/share/store";

import { SharedAnswerView } from "./shared-answer-view";

export type SharedAnswerRouteProps = { params: Promise<{ id: string }> };

// generateMetadata and the page read the same snapshot once per request.
const loadSharedAnswer = cache(getSharedAnswer);

function clip(text: string, maxLength: number) {
  const singleLine = text.replace(/\s+/g, " ").trim();
  return singleLine.length <= maxLength ? singleLine : `${singleLine.slice(0, maxLength - 1).trimEnd()}…`;
}

function toSnapshot({ question, language, answerText, citations, records }: SharedAnswerSnapshot): SharedAnswerSnapshot {
  return { question, language, answerText, citations, records };
}

export async function sharedAnswerMetadata({ params }: SharedAnswerRouteProps, language: Language): Promise<Metadata> {
  const { id } = await params;
  const answer = await loadSharedAnswer(id);

  if (!answer) {
    return { title: dictionaries[language]["shared.notFound"], robots: { index: false } };
  }

  const title = clip(answer.question, 90);
  const description = clip(answer.answerText, 180);
  // One answer has one language; that page is canonical even when opened under the other language's path.
  const canonical = sharedAnswerPath(answer.shareId, siteLanguageOf(answer));

  return {
    title,
    description,
    alternates: { canonical },
    // Shared answers stay out of the sitemap; ones with nothing to check them against are not indexed at all.
    robots: isIndexableSharedAnswer(answer) ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: "article", title, description, url: canonical },
    twitter: { card: "summary_large_image", title, description },
  };
}

export async function SharedAnswerPage({ params }: SharedAnswerRouteProps) {
  const { id } = await params;
  const answer = await loadSharedAnswer(id);

  if (!answer) {
    notFound();
  }

  return <SharedAnswerView snapshot={toSnapshot(answer)} />;
}
