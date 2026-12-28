// Words that crawlers put in their user agent, matched with the rest of the name around them
// ("GPTBot", "Bytespider").
const crawlerWord = /[\w.-]*(?:bot|crawler|crowler|spider|slurp|scraper)(?![a-z])[\w-]*/i;
// Crawlers and HTTP tools whose names have none of those words. These are checked first, since
// their user agents can link to a page named "crawler".
const crawlerName =
  /facebookexternalhit|meta-external\w+|google-inspectiontool|googleother|mediapartners-google|chatgpt-user|claude-user|perplexity-user|diffbot|headlesschrome|lighthouse|whatsapp|curl|wget|python-requests|python-urllib|aiohttp|httpx|scrapy|go-http-client|okhttp|axios|node-fetch|undici|java(?=\/)|libwww-perl/i;
// Cubot is a phone brand, not a crawler.
const phoneBrand = /\bcubot\b/gi;

/** The crawler's name, or null for a regular browser. Bots posing as browsers count as browsers. */
export function botName(userAgent: string | null) {
  const text = (userAgent ?? "").replace(phoneBrand, "").trim();

  if (!text) {
    return "no-user-agent";
  }

  return (text.match(crawlerName) ?? text.match(crawlerWord))?.[0] ?? null;
}

/**
 * One line per page request, e.g. "[visit] bot GPTBot /quran/2" or "[visit] visitor /quran/2".
 * It holds no IP address, query string or browser details, so it cannot be tied to a person.
 */
export function visitLogLine(userAgent: string | null, pathname: string) {
  const bot = botName(userAgent);

  return bot ? `[visit] bot ${bot} ${pathname}` : `[visit] visitor ${pathname}`;
}
