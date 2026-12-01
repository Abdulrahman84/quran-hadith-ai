import type { CheckResponse } from "@/lib/check/types";
import type { Language } from "@/lib/i18n";
import type { RetrievalResponse } from "@/lib/retrieval/types";

// Visitor counts and traffic sources for the website, through Plausible
// (cookieless, no personal data). It stays off unless
// NEXT_PUBLIC_ANALYTICS_DOMAIN is set, so local dev and forks send nothing,
// and the native app build never turns it on.
//
// Events go to this site's own /stats/event route, which relays them to the
// Plausible host, so content blockers that block the analytics host don't
// hide visits. The in-app dashboard analytics (src/lib/analytics, Convex) is
// separate and measures answer quality.

export const analyticsEventPath = "/stats/event";
export const defaultAnalyticsHost = "https://plausible.io";

/** The domain to report visits under, or null when analytics is off for this build. */
export function resolveAnalyticsDomain(domain: string | undefined, nativeApp: string | undefined) {
  const trimmed = domain?.trim() ?? "";

  if (nativeApp === "1" || trimmed === "") {
    return null;
  }

  return trimmed;
}

// Read with literal process.env names so Next inlines them at build time.
export const analyticsDomain = resolveAnalyticsDomain(
  process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN,
  process.env.NEXT_PUBLIC_NATIVE_APP,
);

/** The Plausible host the /stats rewrite forwards to: plausible.io, or a self-hosted instance. */
export function resolveAnalyticsHost(host: string | undefined) {
  const trimmed = host?.trim().replace(/\/+$/, "") ?? "";

  return trimmed === "" ? defaultAnalyticsHost : trimmed;
}

export type SearchMode = "ask" | "check";
export type ResultOutcome = "answer" | "no_source" | "error";

// Event properties are fixed labels only: never question text, IDs or anything about the person.
type AnalyticsEvents = {
  Search: { mode: SearchMode; language: Language };
  Result: { mode: SearchMode; outcome: ResultOutcome };
  "Language Switch": { from: Language; to: Language };
  Share: { mode: SearchMode };
};

/** Whether a finished search showed a sourced answer or the "no matching sources" state. */
export function searchOutcome(retrieval: RetrievalResponse): ResultOutcome {
  return retrieval.status === "empty" || retrieval.answer?.status === "insufficient_sources" ? "no_source" : "answer";
}

/** Whether a finished check found the text in the sources. */
export function checkOutcome(result: CheckResponse): ResultOutcome {
  return result.outcome === "not_found" || result.records.length === 0 ? "no_source" : "answer";
}

type TrackFunction = (name: string, options: { props: Record<string, string> }) => void;

let sendEvent: TrackFunction | null = null;
let started = false;

/** Starts page view tracking once per page load. Does nothing when analytics is off. */
export async function startWebAnalytics() {
  // The literal env checks let the bundler drop the tracker from builds that can't use it.
  if (process.env.NEXT_PUBLIC_NATIVE_APP === "1" || !process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN) {
    return;
  }

  if (analyticsDomain === null || started || typeof window === "undefined") {
    return;
  }

  started = true;
  const { init, track } = await import("@plausible-analytics/tracker");

  // Page views (path, referrer and UTM tags) are captured on load and on every client-side
  // navigation; outbound link, download and form auto-capture stay off.
  init({ domain: analyticsDomain, endpoint: analyticsEventPath, logging: false });
  sendEvent = track;
}

/** Sends a custom event when analytics is running on this page; does nothing otherwise. */
export function trackEvent<Name extends keyof AnalyticsEvents>(name: Name, props: AnalyticsEvents[Name]) {
  sendEvent?.(name, { props });
}
