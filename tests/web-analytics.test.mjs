import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function readSource(relativePath) {
  return fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");
}

// Loads src/lib/web-analytics.ts with the given build env. `importTracker` stands in for
// the dynamic import of the Plausible package, so a test can see whether it was loaded.
function loadWebAnalytics(env, importTracker) {
  const filename = path.join(process.cwd(), "src/lib/web-analytics.ts");
  const transpiled = ts
    .transpileModule(readSource("src/lib/web-analytics.ts"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      fileName: filename,
    })
    .outputText.replace(/^export /gm, "")
    .replace('await import("@plausible-analytics/tracker")', "await importTracker()");
  const sandbox = { process: { env }, window: {}, importTracker, exports: {} };
  vm.runInNewContext(
    `${transpiled}\nexports.api = { analyticsDomain, startWebAnalytics, trackEvent, searchOutcome, checkOutcome, resolveAnalyticsHost };`,
    sandbox,
    { filename },
  );
  return sandbox.exports.api;
}

function fakeTracker() {
  const calls = { init: [], track: [] };
  return {
    calls,
    importTracker: async () => ({
      init: (config) => calls.init.push(config),
      track: (name, options) => calls.track.push([name, options]),
    }),
  };
}

test("analytics stays off and loads nothing when the domain env var is unset", async () => {
  for (const env of [{}, { NEXT_PUBLIC_ANALYTICS_DOMAIN: "  " }]) {
    let imported = false;
    const analytics = loadWebAnalytics(env, async () => {
      imported = true;
      return {};
    });

    assert.equal(analytics.analyticsDomain, null);
    await analytics.startWebAnalytics();
    analytics.trackEvent("Search", { mode: "ask", language: "ar" });
    assert.equal(imported, false);
  }
});

test("analytics stays off in the native app build even with the domain set", async () => {
  let imported = false;
  const analytics = loadWebAnalytics({ NEXT_PUBLIC_ANALYTICS_DOMAIN: "sanaddai.com", NEXT_PUBLIC_NATIVE_APP: "1" }, async () => {
    imported = true;
    return {};
  });

  assert.equal(analytics.analyticsDomain, null);
  await analytics.startWebAnalytics();
  assert.equal(imported, false);
});

test("the web build starts Plausible once, through the first-party event route", async () => {
  const { calls, importTracker } = fakeTracker();
  const analytics = loadWebAnalytics({ NEXT_PUBLIC_ANALYTICS_DOMAIN: " sanaddai.com " }, importTracker);

  await analytics.startWebAnalytics();
  await analytics.startWebAnalytics();
  analytics.trackEvent("Result", { mode: "check", outcome: "no_source" });

  assert.equal(calls.init.length, 1);
  assert.equal(calls.init[0].domain, "sanaddai.com");
  assert.equal(calls.init[0].endpoint, "/stats/event");
  assert.notEqual(calls.init[0].autoCapturePageviews, false);
  assert.deepEqual(JSON.parse(JSON.stringify(calls.track)), [["Result", { props: { mode: "check", outcome: "no_source" } }]]);
  assert.ok(fs.existsSync(path.join(process.cwd(), "src/app/stats/event/route.ts")));
});

test("result outcomes map to answer or no_source without any question text", () => {
  const { searchOutcome, checkOutcome } = loadWebAnalytics({}, async () => ({}));

  assert.equal(searchOutcome({ status: "ok", records: [{}], answer: { status: "ready" } }), "answer");
  assert.equal(searchOutcome({ status: "empty", records: [] }), "no_source");
  assert.equal(searchOutcome({ status: "ok", records: [{}], answer: { status: "insufficient_sources" } }), "no_source");
  assert.equal(checkOutcome({ outcome: "exact", records: [{}] }), "answer");
  assert.equal(checkOutcome({ outcome: "not_found", records: [] }), "no_source");
});

test("the self-hosted Plausible host is normalised and defaults to plausible.io", () => {
  const { resolveAnalyticsHost } = loadWebAnalytics({}, async () => ({}));

  assert.equal(resolveAnalyticsHost(undefined), "https://plausible.io");
  assert.equal(resolveAnalyticsHost("https://stats.example.com/"), "https://stats.example.com");
});

test("the shared shell mounts web analytics only outside the native app", () => {
  const shell = readSource("src/components/root-shell.tsx");

  assert.match(shell, /\{isNativeApp \? <NativeAppBridge \/> : <WebAnalytics \/>\}/);
});

test("custom events never carry the typed question or checked text", () => {
  for (const file of ["src/components/search/use-search-stream.ts", "src/components/check/check-panel.tsx", "src/components/i18n-provider.tsx"]) {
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
