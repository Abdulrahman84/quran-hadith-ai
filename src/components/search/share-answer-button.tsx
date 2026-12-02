"use client";

import { useState } from "react";

import { fetchApi } from "@/lib/api-url";
import type { TranslationKey } from "@/lib/i18n";
import type { RetrievalResponse, ShareableAnswer } from "@/lib/retrieval/types";
import { isShareId, sharedAnswerUrl, siteLanguageOf } from "@/lib/share/snapshot";
import { trackEvent } from "@/lib/web-analytics";

type ShareState =
  | { kind: "idle" }
  | { kind: "creating" }
  /** The link exists but the share sheet needs a fresh tap (Safari drops the tap after the network wait). */
  | { kind: "ready"; url: string }
  | { kind: "copied"; url: string }
  /** Neither the share sheet nor the clipboard worked: show the link to copy by hand. */
  | { kind: "manual"; url: string }
  | { kind: "failed" };

type ShareAnswerButtonProps = {
  retrieval: RetrievalResponse;
  share: ShareableAnswer;
  t: (key: TranslationKey) => string;
};

async function createShareLink(retrieval: RetrievalResponse, share: ShareableAnswer) {
  const response = await fetchApi("/api/share", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: share.token,
      question: retrieval.query,
      language: share.language,
      answerText: retrieval.answer?.text,
      citations: retrieval.answer?.citations,
      records: retrieval.records,
    }),
  });

  if (!response.ok) {
    throw new Error(`Share request failed with ${response.status}.`);
  }

  const body = (await response.json()) as { id?: unknown };
  if (typeof body.id !== "string" || !isShareId(body.id)) {
    throw new Error("Share response had no id.");
  }

  // Built here from the fixed site origin, so links from the apps point at the web too.
  return sharedAnswerUrl(body.id, siteLanguageOf(share));
}

function isAbort(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

function isMissingUserGesture(error: unknown) {
  return error instanceof DOMException && error.name === "NotAllowedError";
}

/** Saves the answer as a public snapshot, then opens the share sheet or copies the link. */
export function ShareAnswerButton({ retrieval, share, t }: ShareAnswerButtonProps) {
  const [state, setState] = useState<ShareState>({ kind: "idle" });
  const [sharedUrl, setSharedUrl] = useState<string | null>(null);

  async function deliver(url: string) {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: retrieval.query, url });
        setState({ kind: "idle" });
        return;
      } catch (error) {
        if (isAbort(error)) {
          setState({ kind: "idle" });
          return;
        }

        if (isMissingUserGesture(error)) {
          setState({ kind: "ready", url });
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setState({ kind: "copied", url });
    } catch {
      setState({ kind: "manual", url });
    }
  }

  async function handleShare() {
    if (sharedUrl) {
      await deliver(sharedUrl);
      return;
    }

    setState({ kind: "creating" });

    try {
      const url = await createShareLink(retrieval, share);
      setSharedUrl(url);
      trackEvent("Share", { mode: "ask" });
      await deliver(url);
    } catch (error) {
      console.error("[share] Creating a share link failed.", error);
      setState({ kind: "failed" });
    }
  }

  const label =
    state.kind === "creating"
      ? t("share.creating")
      : state.kind === "ready"
        ? t("share.ready")
        : state.kind === "copied"
          ? t("share.copied")
          : t("share.button");

  return (
    <div className="mt-4 grid gap-2">
      <button
        className="inline-flex min-h-10 w-fit items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-semibold text-[var(--color-green)] transition hover:bg-[var(--color-primary-soft)] disabled:cursor-wait disabled:opacity-70"
        disabled={state.kind === "creating"}
        onClick={() => void handleShare()}
        type="button"
      >
        <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
          <path
            d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </svg>
        <span aria-live="polite">{label}</span>
      </button>
      {state.kind === "failed" ? (
        <p className="text-xs font-semibold leading-6 text-[var(--color-red)]" role="alert">
          {t("share.failed")}
        </p>
      ) : null}
      {state.kind === "manual" ? (
        <label className="grid gap-1 text-xs font-semibold text-[var(--color-muted)]">
          {t("share.copyManually")}
          <input
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-ink)]"
            dir="ltr"
            onFocus={(event) => event.currentTarget.select()}
            readOnly
            value={state.url}
          />
        </label>
      ) : null}
    </div>
  );
}
