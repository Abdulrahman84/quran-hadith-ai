import assert from "node:assert/strict";
import test from "node:test";

import { createTsRequire } from "./helpers/ts-require.mjs";

const requireTs = createTsRequire(import.meta.filename);
const { botName, visitLogLine } = requireTs("../src/lib/visit-log.ts");

const chrome =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

test("crawlers and HTTP tools are named", () => {
  const cases = {
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)": "Googlebot",
    "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)": "AhrefsBot",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)": "GPTBot",
    "Mozilla/5.0 (Linux; Android 5.0) AppleWebKit/537.36 (compatible; Bytespider; spider-feedback@bytedance.com)": "Bytespider",
    "meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)": "meta-externalagent",
    "facebookexternalhit/1.1": "facebookexternalhit",
    "curl/8.7.1": "curl",
    "python-requests/2.32": "python-requests",
  };

  for (const [userAgent, name] of Object.entries(cases)) {
    assert.equal(botName(userAgent), name, userAgent);
  }

  assert.equal(botName(null), "no-user-agent");
  assert.equal(botName(" "), "no-user-agent");
});

test("regular browsers are visitors", () => {
  for (const userAgent of [
    chrome,
    "Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Linux; Android 13; CUBOT P80) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
  ]) {
    assert.equal(botName(userAgent), null, userAgent);
  }
});

test("the log line has the path but no browser details", () => {
  assert.equal(visitLogLine(chrome, "/quran/2"), "[visit] visitor /quran/2");
  assert.equal(visitLogLine("curl/8.7.1", "/sitemap.xml"), "[visit] bot curl /sitemap.xml");
});
