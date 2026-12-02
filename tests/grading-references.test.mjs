import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

import { createTsRequire } from "./helpers/ts-require.mjs";

const filename = path.join(process.cwd(), "src/lib/retrieval/grading-references.ts");

function loadGrading({ complete }) {
  const fallbackRequire = createTsRequire(filename);
  const sandbox = {
    exports: {},
    module: { exports: {} },
    process: { env: {} },
    require: (id) => (id === "../llm/provider" ? { completeLlmText: complete } : fallbackRequire(id)),
  };
  sandbox.exports = sandbox.module.exports;
  const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { esModuleInterop: true, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(source, sandbox, { filename });
  return sandbox.module.exports;
}

const wordings = (list) => async () => ({ status: "ok", text: JSON.stringify({ wordings: list }), provider: "test" });

const fixture = {
  license: "OpenITI corpus, CC BY-NC-SA 4.0",
  sources: [
    { id: "maqasid_hasana", uri: "0902Sakhawi.MaqasidHasana.JK001160-ara1", repo: "0925AH", commit: "4f0f4562d1e1", filePath: "data/x" },
    { id: "kashf_khafa", uri: "1162Cajluni.KashfKhafa.JK000583-ara1", repo: "1175AH", commit: "2c367f78b779", filePath: "data/y" },
  ],
  entries: [
    {
      id: "maqasid_hasana:120",
      sourceId: "maqasid_hasana",
      number: "125",
      chapter: null,
      headword: "اطلبوا العلم ولو بالصين فإن طلب العلم فريضة على كل مسلم",
      text: "( اطلبوا العلم ولو بالصين ) ... وهو ضعيف من الوجهين بل قال ابن حبان إنه باطل لا أصل له",
      volume: 1,
      page: 121,
    },
    {
      id: "kashf_khafa:395",
      sourceId: "kashf_khafa",
      number: "397",
      chapter: null,
      headword: "أطلبوا العلم ولو بالصين فان طلب العلم فريضة على كل مسلم",
      text: "( أطلبوا العلم ولو بالصين ) ... وهو ضعيف بل قال ابن حبان باطل",
      volume: 1,
      page: 154,
    },
    {
      id: "kashf_khafa:1",
      sourceId: "kashf_khafa",
      number: "1",
      chapter: null,
      headword: "طلب العلم فريضة على كل مسلم",
      text: "( طلب العلم فريضة على كل مسلم ) رواه ابن ماجه",
      volume: 1,
      page: 10,
    },
  ],
};

function writeFixture() {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "grading-")), "index.json");
  fs.writeFileSync(file, JSON.stringify(fixture));
  return file;
}

test("tokens ignore diacritics, hamza forms and the article", () => {
  const { gradingTokens } = loadGrading({ complete: wordings([]) });
  assert.deepEqual([...gradingTokens("أُطْلُبُوا العِلْمَ")], ["اطلبوا", "علم"]);
});

test("a match needs most of the saying, so a shared phrase alone is not enough", () => {
  const { gradingTokens, matchScore } = loadGrading({ complete: wordings([]) });
  const china = new Set(gradingTokens(fixture.entries[0].headword));

  assert.ok(matchScore([...gradingTokens("اطلبوا العلم ولو بالصين")], china) >= 0.7);
  assert.ok(matchScore([...gradingTokens("فضل طلب العلم والعلماء")], china) < 0.7);
  assert.equal(matchScore([...gradingTokens("العلم")], china), 0);
});

test("an English question finds the saying in each book through its Arabic wording", async () => {
  const { searchGradingReferences } = loadGrading({ complete: wordings(["اطلبوا العلم ولو بالصين"]) });
  const result = await searchGradingReferences("Give me the hadith about seeking knowledge even in China.", "english", {
    GRADING_REFERENCES_PATH: writeFixture(),
  });

  assert.deepEqual(
    Array.from(result.records, (record) => [record.sourceKind, record.collection, record.reference]),
    [
      ["grading", "maqasid_hasana", "no. 125, p. 121"],
      ["grading", "kashf_khafa", "no. 397, p. 154"],
    ],
  );
  assert.match(result.records[0].arabicText, /باطل لا أصل له/);
  assert.equal(result.records[0].displayName, "al-Sakhawi, al-Maqasid al-Hasana");
  assert.match(result.records[0].sourceReference, /^https:\/\/github\.com\/OpenITI\/0925AH\/blob\//);
});

test("an Arabic question that quotes the saying matches even when the model returns nothing", async () => {
  const { searchGradingReferences } = loadGrading({ complete: wordings([]) });
  const result = await searchGradingReferences("هل حديث اطلبوا العلم ولو بالصين صحيح؟", "arabic", {
    GRADING_REFERENCES_PATH: writeFixture(),
  });

  assert.equal(result.records.length, 2);
  assert.equal(result.records[0].reference, "رقم 125، ص 121");
});

test("a general question and a missing index return no gradings", async () => {
  const general = loadGrading({ complete: wordings([]) });
  assert.equal(
    (await general.searchGradingReferences("What does Islam say about patience?", "english", { GRADING_REFERENCES_PATH: writeFixture() })).records.length,
    0,
  );

  let called = false;
  const unset = loadGrading({ complete: async () => ((called = true), { status: "ok", text: "{}" }) });
  assert.equal((await unset.searchGradingReferences("anything", "english", {})).records.length, 0);
  assert.equal(called, false);
});

test("a short Arabic topic is not searched as if it quoted a saying", async () => {
  const { searchGradingReferences } = loadGrading({ complete: wordings([]) });
  const result = await searchGradingReferences("طلب العلم", "arabic", { GRADING_REFERENCES_PATH: writeFixture() });
  assert.equal(result.records.length, 0);
});
