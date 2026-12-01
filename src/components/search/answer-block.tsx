import type { ReactNode } from "react";

type AnswerBlockProps = {
  title: string;
  text: string;
  citations: string[];
  dir: "ltr" | "rtl";
  /** Extra actions under the citations, such as the Share button. */
  actions?: ReactNode;
};

/** A checked answer with its citation labels, used by the live search and shared answer pages. */
export function AnswerBlock({ title, text, citations, dir, actions }: AnswerBlockProps) {
  return (
    <div className="answer-block">
      <p className="home-section-label">{title}</p>
      <p className="answer-text whitespace-pre-wrap" dir={dir}>
        {text}
      </p>
      {citations.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {citations.map((citation) => (
            <span className="source-detail-badge" key={citation}>
              {citation}
            </span>
          ))}
        </div>
      ) : null}
      {actions}
    </div>
  );
}
