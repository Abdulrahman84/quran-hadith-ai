import type { Language, TranslationKey } from "@/lib/i18n";
import type { RetrievalResponse } from "@/lib/retrieval/types";

import { AnswerBlock } from "./answer-block";
import { getAnswerStatusKey, getWarningKey, warningToneClass } from "./search-display";
import { ShareAnswerButton } from "./share-answer-button";
import { SourceResults, type ResultSourceFilter } from "./source-results";

type SearchResultProps = {
  retrieval: RetrievalResponse | null;
  draftWasReplaced: boolean;
  sourceFilter: ResultSourceFilter;
  onSourceFilterChange: (filter: ResultSourceFilter) => void;
  sourcePage: number;
  onSourcePageChange: (update: (page: number) => number) => void;
  language: Language;
  t: (key: TranslationKey) => string;
};

export function SearchResult({
  retrieval,
  draftWasReplaced,
  sourceFilter,
  onSourceFilterChange,
  sourcePage,
  onSourcePageChange,
  language,
  t,
}: SearchResultProps) {
  return (
    <>
      {retrieval?.status === "empty" ? (
        <p className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-sm font-semibold leading-7 text-[var(--color-muted)]">
          {t("result.empty")}
        </p>
      ) : null}
      {retrieval?.quotationMatch?.state === "similar" ? (
        <p className="mb-3 rounded-lg border border-[var(--color-gold)]/40 bg-[var(--color-gold-soft)] p-3 text-sm font-semibold leading-7 text-[var(--color-ink)]">
          {t("result.similarSourceNotice")}
        </p>
      ) : null}
      {draftWasReplaced ? (
        <p className="mb-3 rounded-lg border border-[var(--color-gold)]/40 bg-[var(--color-gold-soft)] p-3 text-sm font-semibold leading-7 text-[var(--color-ink)]" role="status">
          {t("result.draftReplaced")}
        </p>
      ) : null}
      {retrieval?.answer?.status === "ready" && retrieval.answer.text ? (
        <AnswerBlock
          actions={
            retrieval.share ? (
              <ShareAnswerButton key={retrieval.share.token} retrieval={retrieval} share={retrieval.share} t={t} />
            ) : null
          }
          citations={retrieval.answer.citations}
          dir={language === "ar" ? "rtl" : "ltr"}
          text={retrieval.answer.text}
          title={t("result.answerTitle")}
        />
      ) : (
        <p
          className={`mt-3 rounded-lg border p-3 text-sm font-semibold leading-7 ${
            retrieval?.answer?.status === "error"
              ? "border-[var(--color-red)]/24 bg-[var(--color-error-soft)] text-[var(--color-red)]"
              : "border-[var(--color-border)] bg-[var(--color-primary-soft)] text-[var(--color-green)]"
          }`}
        >
          {t(getAnswerStatusKey(retrieval?.answer))}
        </p>
      )}

      <SourceResults
        filter={sourceFilter}
        language={language}
        onFilterChange={onSourceFilterChange}
        onPageChange={onSourcePageChange}
        page={sourcePage}
        records={retrieval?.records ?? []}
        t={t}
      />

      {retrieval?.warnings.length ? (
        <div className="mt-4 grid gap-2">
          {retrieval.warnings.map((warning) => (
            <p className={`rounded-lg border p-3 text-sm font-medium leading-6 ${warningToneClass(warning)}`} key={warning.code}>
              {t(getWarningKey(warning))}
            </p>
          ))}
        </div>
      ) : null}
    </>
  );
}
