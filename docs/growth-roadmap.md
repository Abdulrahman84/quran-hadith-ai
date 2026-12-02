# Growth roadmap

How Sanad gets more visitors and users. Last updated 2026-11-30.

## Positioning

General chatbots answer from memory, so they can invent a hadith, misquote a verse or make up a grade and still sound sure. Sanad looks up the real text first and shows each one with its source. If it can't find a source, it says so.

One-line pitch: **"Every answer comes with its source. If it can't cite it, it won't say it."**

- Call it a source finder or research assistant, never an "AI scholar" or "Islamic ChatGPT".
- Never claim 100% accuracy. Say "every claim is cited so you can verify it."
- Treat refusing fatwas as a trust signal and show it in marketing.

## 1. Clear the Play Store production gate

Production access needs 12 testers opted in for 14 days in a row. Until that's done, nothing else matters much on Android, so it comes first.

- [ ] Recruit 15–20 testers so a few dropping out doesn't reset the clock. Places to find them:
  - mosque and MSA WhatsApp groups, friends
  - r/MuslimLounge, r/islam (read their self-promo rules first)
  - tester-swap groups like r/AndroidClosedTesting
- [ ] Ask each tester for one piece of feedback. That gives early reviews and testimonials.

## 2. Website SEO

People already search Google for things like "hadith about patience" or "tafsir of Ayat al-Kursi". That's the traffic to win. Sanad's citation-first approach suits this well, because Google favours sourced content on religious topics.

Done:
- [x] `sitemap.xml` and `robots.txt` (blocks `/api/` and `/dashboard`)
- [x] Search title, description, keywords, canonical URLs and social preview tags
- [x] Per-page titles and descriptions; dashboard set to `noindex`
- [x] Social preview image (`src/app/opengraph-image.tsx`)
- [x] WebSite structured data
- [x] English at its own URLs under `/en`, with `hreflang` links and both languages in the sitemap

Next:
- [x] Submit `https://sanaddai.com/sitemap.xml` in Google Search Console after deploying.
- [x] Public pages people can land on from search: every ayah (`/quran/2/255`) and every hadith in the six books (`/hadith/bukhari/1`), in both languages, each with its own title and description.
- [ ] Topic pages (`/topics/patience`) that gather the ayahs and hadith on one subject.
- [x] Shareable answers: a link that opens a read-only answer page, so every share brings in new visitors.

## 3. App Store and Play listings

Sanad already ships English and Arabic, so both listings should be as strong as each other.

Done (in `fastlane/metadata`):
- [x] iOS keywords no longer repeat words already in the name and subtitle; added verification and source terms in English and Arabic.
- [x] iOS promo text and Play short description lead with how Sanad differs from chatbots.
- [x] "Why not ask a general AI chatbot?" paragraph in all four full descriptions.

Next:
- [ ] Upload: iOS promo text can change any time; keywords and description ship with the next version. The Play listing can be updated any time.
- [x] Raw screenshots in Arabic and English (`fastlane/screenshots/ios`, Play crops in `fastlane/metadata/android/*/images`): cited answer, sources, check, home.
- [ ] Add caption frames to the screenshots, and an English "check a text" shot.
- [ ] Keep searchable terms in the subtitle and short description: hadith, tafsir, Quran search, Islamic Q&A, authentic sources.
- [ ] Ask for a review after a user's 3rd good search, not on first launch.

## 4. Proof that convinces

Don't argue that Sanad is better than a general chatbot; show it. People believe what they can check themselves.

### Side-by-side tests
Ask a general chatbot and Sanad the same tricky question and record both answers. Example: *"Give me the hadith about seeking knowledge even in China."* A chatbot often presents it as authentic; Sanad shows the grading, since scholars widely consider it very weak or fabricated.

- [ ] Collect 5–10 questions where chatbots invent or misgrade a hadith or misquote a verse.
- [ ] Record each comparison as a short video and a screenshot pair.
- [ ] Use them in social posts, store screenshots and on the landing page.

### "Check it yourself" links
Every citation should open the source text with its reference (book, number, grader). Invite people to verify it: that confidence is the selling point.

- [x] Link each hadith citation to its page with the full text, collection, number and grader.
- [x] Link Quran and tafsir citations to the ayah page with its tafsir.
- [ ] Add a "Verify this source" prompt next to citations.

### Show what it refuses to do
When a question needs a fatwa, Sanad points to scholars instead. For religious questions, that builds trust rather than looking like a weakness.

- [ ] Include one refusal example in marketing (landing page, a store screenshot, a video).

### Be open about sources
Vague claims like "AI trained on Islamic texts" are exactly what makes people suspicious.

- [ ] Link `/source-policy` and `/how-it-works` from the landing page, store listings and social profiles.
- [ ] Name the exact hadith collections and tafsir works everywhere Sanad is described.

## 5. Lead with what makes Sanad different

Most "Islamic AI" apps make up hadith. Sanad cites real sources, shows grades and never issues fatwas. That's the pitch in every piece of content.

- [ ] Short videos (TikTok, Reels, Shorts), 3–5 a week: ask a question, show the cited answer with its grade.
- [ ] Side-by-side comparison content: a general chatbot invents a hadith, Sanad shows the real one with its source (see section 4). This is the content most likely to spread.
- [ ] Time it with the calendar: Ramadan 2027 starts around mid-February, so build the audience before then. Daily-ayah and Ramadan-question content travels well during it.

## 6. Use trust networks

One endorsement from a scholar is worth more than ads.

- [ ] Reach out to imams, Islamic studies teachers, Muslim student associations and Islamic school groups.
- [ ] Ask a few students of knowledge or imams to try to break it. Their feedback improves the product, and their approval is the strongest marketing.
- [ ] Post on Product Hunt, Hacker News (Show HN) and r/SideProject. The technical side (MCP, separate source layers, citation checks) will interest those audiences too.

## 7. Measure what's working

The website counts visits with Umami Cloud (free Hobby plan): no cookies, nothing stored on the device, no IP addresses kept, totals only. The privacy page says exactly what it records. The apps send nothing; App Store Connect and Play Console downloads cover them.

- [x] Add a privacy-friendly tool (Umami). It is off unless `NEXT_PUBLIC_ANALYTICS_WEBSITE_ID` is set when the site is built, and never runs in the app build.
- [x] Create the Umami website for `sanaddai.com` and put its website ID in `render.yaml` and on Render.
- Events go from the browser straight to `gateway.umami.is`. Don't route them through this site: Umami reads the visitor IP from Cloudflare's header, so a relay would make every visit look like the Render server.
- [ ] Use UTM links on everything posted.

### Where to see the numbers

- Visits, top pages (`/` vs `/en`), referrers, countries and campaigns: the Umami dashboard for `sanaddai.com`.
- Custom events, under Events (Umami lists them by name, nothing to set up first):
  - `Search`: props `mode` (`ask` or `check`) and `language` (`ar` or `en`).
  - `Result`: props `mode` and `outcome` (`answer`, `no_source` or `error`).
  - `Language Switch`: props `from` and `to`.
  - `Share`: prop `mode`. Sent when someone creates a share link for an answer.
- Answer quality, sources found and response times: the in-app `/dashboard` (Convex). Umami is for where visitors come from; the dashboard is for how well Sanad answers.

### UTM links

Umami reads `utm_source`, `utm_medium` and `utm_campaign` from the page address, so tag every link you post:

```
https://sanaddai.com/?utm_source=tiktok&utm_medium=video&utm_campaign=fabricated-hadith-1
https://sanaddai.com/en?utm_source=reddit&utm_medium=post&utm_campaign=show-hn
```

- `utm_source`: where the link sits: `tiktok`, `instagram`, `youtube`, `x`, `reddit`, `hn`, `whatsapp`, `newsletter`, or a partner's name.
- `utm_medium`: the kind of placement: `video`, `post`, `bio`, `comment`, `message`, `email`.
- `utm_campaign`: the piece of content or push, lowercase with hyphens: `ramadan-2027`, `chatbot-comparison-3`.
- Use the same spelling every time. `TikTok` and `tiktok` count as two sources.
- In profile bios use `utm_medium=bio`, so you can tell bio clicks from post links.
