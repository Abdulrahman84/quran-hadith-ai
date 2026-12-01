"use client";

import Link from "next/link";
import { useState } from "react";

import { useI18n } from "@/components/i18n-provider";
import { AnswerBlock } from "@/components/search/answer-block";
import { SourceResults, type ResultSourceFilter } from "@/components/search/source-results";
import type { SharedAnswerSnapshot } from "@/lib/share/snapshot";

/** The read-only page body for a shared answer: question, cited answer, sources and a way to ask your own. */
export function SharedAnswerView({ snapshot }: { snapshot: SharedAnswerSnapshot }) {
  const { language, t, localize } = useI18n();
  const [sourceFilter, setSourceFilter] = useState<ResultSourceFilter>("all");
  const [sourcePage, setSourcePage] = useState(1);
  const answerDir = snapshot.language === "arabic" ? "rtl" : "ltr";

  return (
    <main className="relative min-h-screen overflow-x-clip pt-20 text-[var(--color-ink)]">
      <section className="relative z-10 mx-auto flex w-full max-w-[780px] flex-col gap-4 px-5 py-4 text-start sm:px-8 sm:py-8">
        <div className="animate-rise">
          <p className="page-kicker">{t("shared.eyebrow")}</p>
          <h1 className="mt-2 text-2xl font-bold leading-snug text-[var(--color-ink)] sm:text-3xl" dir={answerDir}>
            {snapshot.question}
          </h1>
        </div>

        <article className="answer-preview flex flex-col rounded-2xl p-4 sm:p-5">
          <AnswerBlock
            citations={snapshot.citations}
            dir={answerDir}
            text={snapshot.answerText}
            title={t("result.answerTitle")}
          />
          <p className="mt-4 rounded-lg border border-[var(--color-gold)]/40 bg-[var(--color-gold-soft)] p-3 text-sm font-semibold leading-7 text-[var(--color-ink)]">
            {t("shared.checkNotice")}
          </p>

          <h2 className="mt-6 text-lg font-bold text-[var(--color-ink)]">{t("result.recordsTitle")}</h2>
          <SourceResults
            filter={sourceFilter}
            language={language}
            onFilterChange={setSourceFilter}
            onPageChange={setSourcePage}
            page={sourcePage}
            records={snapshot.records}
            t={t}
          />
        </article>

        <aside className="home-note">
          <p className="home-note-title">{t("shared.ctaTitle")}</p>
          <p className="home-note-text">{t("shared.ctaText")}</p>
          <Link
            className="action-button mt-4 inline-flex h-[52px] items-center justify-center gap-3 rounded-[10px] bg-[var(--color-green)] px-8 text-sm font-bold text-white"
            href={localize("/")}
          >
            {t("shared.ctaButton")}
          </Link>
        </aside>
      </section>
    </main>
  );
}
