import type { CheckResponse } from "@/lib/check/types";
import type { Language } from "@/lib/i18n";
import type { RetrievalResponse } from "@/lib/retrieval/types";

// Visitor counts and traffic sources for the website, through Umami Cloud
// (cookieless, no personal data). It stays off unless
// NEXT_PUBLIC_ANALYTICS_WEBSITE_ID is set, so local dev and forks send nothing,
// and the native app build never turns it on.
//
// The browser sends events straight to Umami. A relay through this site would
// not work: Umami's gateway sits behind Cloudflare and reads the visitor's IP
// from Cloudflare's header, so every visit would look like the Render server.
// The in-app dashboard analytics (src/lib/analytics, Convex) is separate and
// measures answer quality.

export const umamiEndpoint = "https://gateway.umami.is/api/send";

/** The Umami website ID to report visits under, or null when analytics is off for this build. */
export function resolveAnalyticsWebsiteId(websiteId: string | undefined, nativeApp: string | undefined) {
  const trimmed = websiteId?.trim() ?? "";

  if (nativeApp === "1" || trimmed === "") {
    return null;
  }

  return trimmed;
}

// Read with literal process.env names so Next inlines them at build time.
export const analyticsWebsiteId = resolveAnalyticsWebsiteId(
  process.env.NEXT_PUBLIC_ANALYTICS_WEBSITE_ID,
  process.env.NEXT_PUBLIC_NATIVE_APP,
);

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

type UmamiPayload = {
  website: string;
  hostname: string;
  url: string;
  referrer: string;
  language: string;
  screen: string;
  name?: string;
  data?: Record<string, string>;
};

let started = false;
let lastPageUrl: string | null = null;

/** Starts page view tracking once per page load. Does nothing when analytics is off. */
export function startWebAnalytics() {
  // The literal env checks let the bundler drop the tracker from builds that can't use it.
  if (process.env.NEXT_PUBLIC_NATIVE_APP === "1" || !process.env.NEXT_PUBLIC_ANALYTICS_WEBSITE_ID) {
    return;
  }

  if (analyticsWebsiteId === null || started || typeof window === "undefined") {
    return;
  }

  started = true;
  trackPageView(document.referrer);

  // Client-side navigations change the URL through the History API without a page load.
  for (const method of ["pushState", "replaceState"] as const) {
    const original = window.history[method];

    window.history[method] = function (this: History, ...args: Parameters<History["pushState"]>) {
      original.apply(this, args);
      trackPageView();
    };
  }

  window.addEventListener("popstate", () => trackPageView());
}

/** Sends a custom event when analytics is running on this page; does nothing otherwise. */
export function trackEvent<Name extends keyof AnalyticsEvents>(name: Name, props: AnalyticsEvents[Name]) {
  if (!started) {
    return;
  }

  send({ ...basePayload(), name, data: props });
}

function trackPageView(documentReferrer = "") {
  const url = currentPageUrl();

  // replaceState also fires for scroll and state updates that keep the same address.
  if (url === lastPageUrl) {
    return;
  }

  const referrer = lastPageUrl === null ? externalReferrer(documentReferrer) : "";

  lastPageUrl = url;
  send({ ...basePayload(), referrer });
}

// The page title is left out on purpose: a shared answer's title is the question someone asked.
function basePayload(): UmamiPayload {
  return {
    website: analyticsWebsiteId ?? "",
    hostname: window.location.hostname,
    url: currentPageUrl(),
    referrer: "",
    language: window.navigator.language,
    screen: `${window.screen.width}x${window.screen.height}`,
  };
}

/** Path and query only; the query carries campaign tags such as utm_source. */
function currentPageUrl() {
  return `${window.location.pathname}${window.location.search}`;
}

/** Links within the site are not traffic sources. */
function externalReferrer(referrer: string) {
  try {
    return referrer && new URL(referrer).hostname !== window.location.hostname ? referrer : "";
  } catch {
    return "";
  }
}

function send(payload: UmamiPayload) {
  // A lost visit count must never surface as an error to the reader.
  void fetch(umamiEndpoint, {
    method: "POST",
    keepalive: true,
    credentials: "omit",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "event", payload }),
  }).catch(() => undefined);
}
