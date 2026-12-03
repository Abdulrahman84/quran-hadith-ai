#!/usr/bin/env node
// Builds the grading-reference index: classical books that grade sayings commonly attributed to
// the Prophet ﷺ, split into one record per numbered entry with its page. The texts come from the
// OpenITI corpus (CC BY-NC-SA 4.0), pinned to a commit so every citation can be traced.
//
// Usage: node scripts/build-grading-references.mjs [output.json]
// Default output: data/grading-references.json (not committed; point GRADING_REFERENCES_PATH at it).

import fs from "node:fs";
import path from "node:path";

const sources = [
  {
    id: "maqasid_hasana",
    titleAr: "المقاصد الحسنة في بيان كثير من الأحاديث المشتهرة على الألسنة",
    titleEn: "al-Maqasid al-Hasana",
    authorAr: "السخاوي",
    authorEn: "al-Sakhawi",
    died: 902,
    uri: "0902Sakhawi.MaqasidHasana.JK001160-ara1",
    repo: "0925AH",
    commit: "4f0f4562d1e13083c593e3a0ca6a19a3eb33805e",
    filePath: "data/0902Sakhawi/0902Sakhawi.MaqasidHasana/0902Sakhawi.MaqasidHasana.JK001160-ara1",
    headword: "parentheses",
  },
  {
    id: "kashf_khafa",
    titleAr: "كشف الخفاء ومزيل الإلباس عما اشتهر من الأحاديث على ألسنة الناس",
    titleEn: "Kashf al-Khafa",
    authorAr: "العجلوني",
    authorEn: "al-Ajluni",
    died: 1162,
    uri: "1162IbnMuammadAbuFidaCajluni.KashfKhafa.JK000583-ara1",
    repo: "1175AH",
    commit: "2c367f78b779757652ee59df503fdc9312ec2f06",
    filePath:
      "data/1162IbnMuammadAbuFidaCajluni/1162IbnMuammadAbuFidaCajluni.KashfKhafa/1162IbnMuammadAbuFidaCajluni.KashfKhafa.JK000583-ara1",
    headword: "parentheses",
  },
  {
    id: "fawaid_majmua",
    titleAr: "الفوائد المجموعة في الأحاديث الموضوعة",
    titleEn: "al-Fawa'id al-Majmu'a",
    authorAr: "الشوكاني",
    authorEn: "al-Shawkani",
    died: 1250,
    uri: "1255Shawkani.FawaidMajmuca.JK001091-ara1",
    repo: "1275AH",
    commit: "d6d3091d7477cc4d2f4cdcd71e5873e90f5d28e8",
    filePath: "data/1255Shawkani/1255Shawkani.FawaidMajmuca/1255Shawkani.FawaidMajmuca.JK001091-ara1",
    headword: "plus",
  },
];

const pageMarker = /PageV(\d+)P(\d+)/g;

async function fetchText(source) {
  const url = `https://raw.githubusercontent.com/OpenITI/${source.repo}/${source.commit}/${source.filePath}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${source.id}: ${response.status} for ${url}`);
  }
  return response.text();
}

// OpenITI mARkdown: "# " starts a paragraph, "~~" continues the previous line, "### |" is a heading.
function paragraphs(raw) {
  const body = raw.split("#META#Header#End#").pop();
  const result = [];
  for (const line of body.split("\n")) {
    if (line.startsWith("~~")) {
      if (result.length > 0) result[result.length - 1] += ` ${line.slice(2)}`;
    } else if (line.startsWith("#")) {
      result.push(line.replace(/^#+\s*/, ""));
    }
  }
  return result.map((text) => text.replace(/\bms\d+\b/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
}

function headwordOf(text, style) {
  if (style === "parentheses") {
    const match = text.match(/^\(\s*([^)]+?)\s*\)/);
    return match ? match[1] : null;
  }
  const end = text.indexOf("+");
  return end > 0 ? text.slice(0, end).trim() : null;
}

function cleanBody(text) {
  return text.replace(pageMarker, " ").replace(/\s*\+\s*/g, " ").replace(/\s+/g, " ").trim();
}

function splitEntries(source, raw) {
  const entries = [];
  let chapter = null;
  // A page marker closes the page it follows, so an entry is on the first page marked after it starts.
  let pendingStart = [];

  for (const paragraph of paragraphs(raw)) {
    const markers = [...paragraph.matchAll(pageMarker)];
    const heading = paragraph.match(/^\|\s*(.+)$/);
    const numbered = paragraph.match(/^(\d+)\s+(?:حديث\s+)?(.*)$/);

    if (heading) {
      chapter = cleanBody(heading[1]).replace(/^=\s*|\s*=$/g, "");
    } else if (numbered) {
      const rest = numbered[2];
      const headword = headwordOf(rest, source.headword);
      if (headword) {
        const entry = {
          id: `${source.id}:${entries.length + 1}`,
          sourceId: source.id,
          number: numbered[1],
          chapter: source.headword === "plus" ? chapter : null,
          headword: cleanBody(headword),
          text: cleanBody(rest),
          volume: null,
          page: null,
        };
        entries.push(entry);
        pendingStart.push(entry);
      }
    } else if (entries.length > 0) {
      entries[entries.length - 1].text += ` ${cleanBody(paragraph)}`;
    }

    if (markers.length > 0) {
      const [, volume, page] = markers[0];
      for (const entry of pendingStart) {
        entry.volume = Number(volume);
        entry.page = Number(page);
      }
      pendingStart = [];
    }
  }

  return entries;
}

const output = path.resolve(process.argv[2] ?? "data/grading-references.json");
const index = {
  generatedAt: new Date().toISOString(),
  license: "OpenITI corpus, CC BY-NC-SA 4.0 (https://creativecommons.org/licenses/by-nc-sa/4.0/)",
  sources: sources.map((source) => Object.fromEntries(Object.entries(source).filter(([key]) => key !== "headword"))),
  entries: [],
};

for (const source of sources) {
  const entries = splitEntries(source, await fetchText(source));
  console.log(`${source.id}: ${entries.length} entries`);
  index.entries.push(...entries);
}

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, JSON.stringify(index));
console.log(`Wrote ${index.entries.length} entries to ${output}`);
