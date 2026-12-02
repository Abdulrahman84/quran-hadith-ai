import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function readSource(relativePath) {
  return fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");
}

// Loads src/lib/web-analytics.ts with the given build env in a fake browser that records
// every request the tracker sends.
function loadWebAnalytics(env, { referrer = "", search = "" } = {}) {
  const filename = path.join(process.cwd(), "src/lib/web-analytics.ts");
  const transpiled = ts
    .transpileModule(readSource("src/lib/web-analytics.ts"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      fileName: filename,
    })
    .outputText.replace(/^import .*$/gm, "")
    .replace(/^export /gm, "");
  const sent = [];
  const listeners = {};
  const location = { hostname: "sanaddai.com", pathname: "/", search };
  const history = {
    pushState(_state, _title, url) {
      [location.pathname, location.search = ""] = url.split(/(?=\?)/);
    },
    replaceState() {},
  };
  const window = {
    location,
    history,
    navigator: { language: "ar" },
    screen: { width: 390, height: 844 },
    addEventListener: (type, listener) => (listeners[type] = listener),
  };
  const fetch = async (url, init) => {
    sent.push({ url, init, body: JSON.parse(init.body) });
    return {};
  };
  const sandbox = { process: { env }, window, document: { referrer }, fetch, URL, exports: {} };
  vm.runInNewContext(
    `${transpiled}\nexports.api = { analyticsWebsiteId, startWebAnalytics, trackEvent, searchOutcome, checkOutcome };`,
    sandbox,
    { filename },
  );
  return { ...sandbox.exports.api, sent, history, listeners };
}

const websiteId = "4f1c2b9e-0000-4000-8000-000000000000";

test("analytics stays off and sends nothing when the website ID is unset", () => {
  for (const env of [{}, { NEXT_PUBLIC_ANALYTICS_WEBSITE_ID: "  " }]) {
    const analytics = loadWebAnalytics(env);

    assert.equal(analytics.analyticsWebsiteId, null);
    analytics.startWebAnalytics();
    analytics.trackEvent("Search", { mode: "ask", language: "ar" });
    assert.equal(analytics.sent.length, 0);
  }
});

test("analytics stays off in the native app build even with the website ID set", () => {
  const analytics = loadWebAnalytics({ NEXT_PUBLIC_ANALYTICS_WEBSITE_ID: websiteId, NEXT_PUBLIC_NATIVE_APP: "1" });

  assert.equal(analytics.analyticsWebsiteId, null);
  analytics.startWebAnalytics();
  assert.equal(analytics.sent.length, 0);
});

test("the web build sends one page view per address straight to Umami", () => {
  const analytics = loadWebAnalytics(
    { NEXT_PUBLIC_ANALYTICS_WEBSITE_ID: ` ${websiteId} ` },
    { referrer: "https://www.tiktok.com/", search: "?utm_source=tiktok" },
  );

  analytics.startWebAnalytics();
  analytics.startWebAnalytics();
  analytics.history.replaceState({}, "", "/?utm_source=tiktok");
  analytics.history.pushState({}, "", "/en/quran");

  assert.equal(analytics.sent.length, 2);
  assert.ok(analytics.sent.every(({ url, init }) => url === "https://gateway.umami.is/api/send" && init.credentials === "omit"));

  const [first, second] = analytics.sent.map(({ body }) => body);

  assert.equal(first.type, "event");
  assert.equal(first.payload.website, websiteId);
  assert.equal(first.payload.url, "/?utm_source=tiktok");
  assert.equal(first.payload.referrer, "https://www.tiktok.com/");
  assert.equal(first.payload.name, undefined);
  assert.equal(first.payload.title, undefined, "a shared answer's title is the question, so titles are never sent");
  assert.equal(second.payload.url, "/en/quran");
  assert.equal(second.payload.referrer, "");
});

test("links within the site are not counted as referrers", () => {
  const analytics = loadWebAnalytics({ NEXT_PUBLIC_ANALYTICS_WEBSITE_ID: websiteId }, { referrer: "https://sanaddai.com/en" });

  analytics.startWebAnalytics();
  assert.equal(analytics.sent[0].body.payload.referrer, "");
});

test("custom events carry only their fixed labels", () => {
  const analytics = loadWebAnalytics({ NEXT_PUBLIC_ANALYTICS_WEBSITE_ID: websiteId });

  analytics.trackEvent("Result", { mode: "check", outcome: "no_source" });
  assert.equal(analytics.sent.length, 0, "nothing is sent before the tracker starts");

  analytics.startWebAnalytics();
  analytics.trackEvent("Result", { mode: "check", outcome: "no_source" });

  const { payload } = analytics.sent.at(-1).body;

  assert.equal(payload.name, "Result");
  assert.deepEqual(JSON.parse(JSON.stringify(payload.data)), { mode: "check", outcome: "no_source" });
});

test("result outcomes map to answer or no_source without any question text", () => {
  const { searchOutcome, checkOutcome } = loadWebAnalytics({});

  assert.equal(searchOutcome({ status: "ok", records: [{}], answer: { status: "ready" } }), "answer");
  assert.equal(searchOutcome({ status: "empty", records: [] }), "no_source");
  assert.equal(searchOutcome({ status: "ok", records: [{}], answer: { status: "insufficient_sources" } }), "no_source");
  assert.equal(checkOutcome({ outcome: "exact", records: [{}] }), "answer");
  assert.equal(checkOutcome({ outcome: "not_found", records: [] }), "no_source");
});

test("the shared shell mounts web analytics only outside the native app", () => {
  const shell = readSource("src/components/root-shell.tsx");

  assert.match(shell, /\{isNativeApp \? <NativeAppBridge \/> : <WebAnalytics \/>\}/);
});

test("custom events never carry the typed question or checked text", () => {
  for (const file of [
    "src/components/search/use-search-stream.ts",
    "src/components/check/check-panel.tsx",
    "src/components/i18n-provider.tsx",
    "src/components/search/share-answer-button.tsx",
  ]) {
    for (const [, props] of readSource(file).matchAll(/trackEvent\("[^"]+", (\{[^}]*\})/g)) {
      assert.doesNotMatch(props, /trimmed|question|checkedText|text\b/, `${file}: ${props}`);
    }
  }
});

test("the privacy page describes the visit counter in both languages", () => {
  const dictionary = readSource("src/lib/i18n.ts");

  assert.ok(readSource("src/app/(ar)/privacy/page.tsx").includes('"privacy.visits.text"'));
  for (const key of ["privacy.visits.title", "privacy.visits.text"]) {
    assert.equal(dictionary.match(new RegExp(`"${key.replaceAll(".", "\\.")}"`, "g"))?.length, 2, key);
  }
});

test("the visit counter has no relay route and no Plausible package", () => {
  assert.ok(!fs.existsSync(path.join(process.cwd(), "src/app/stats/event/route.ts")));
  assert.doesNotMatch(readSource("package.json"), /plausible/);
  assert.match(readSource("Dockerfile"), /ARG NEXT_PUBLIC_ANALYTICS_WEBSITE_ID/);
});
