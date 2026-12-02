import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import {
  QUESTION_STEMS,
  SOUNDS,
  checkPages,
  lessonCandidates,
  loadPages,
  renderHtml,
  typedFromKeys
} from "../render.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const htmlPath = path.join(root, "index.html");
const pdfPath = path.join(root, "oo-worksheets-DRAFT.pdf");

function loadEngineFile(file) {
  const context = { console, window: {}, globalThis: {} };
  context.window = context;
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(file, "utf8"), context);
  return context.OO;
}

const bundle = loadPages();
const { pages } = bundle;
const html = fs.readFileSync(htmlPath, "utf8");

assert.equal(pages.length, 40);
assert.deepEqual(pages.map((page) => page.id), Array.from({ length: 40 }, (_, i) => "L" + String(i + 1).padStart(2, "0")));
assert.deepEqual(SOUNDS, [
  "f", "short a", "t", "c", "j", "h", "short i", "s", "k", "th",
  "d", "n", "r", "short e", "ee", "a-e", "i-e", "sh", "ch", "short o",
  "o-e", "l", "p", "short u", "g", "u-e", "m", "b", "w", "wh",
  "v", "qu", "y", "z", "short oo", "long oo", "aw", "ou/ow", "ng", "x"
]);

const errors = checkPages(pages);
assert.deepEqual(errors, [], errors.join("\n"));

assert.equal(html, renderHtml(bundle));
assert.equal((html.match(/class="sheet"/g) || []).length, 40);
assert.equal((html.match(/class="draft-flag">DRAFT/g) || []).length, 40);
assert.equal((html.match(/Teacher signature/g) || []).length, 40);
assert.equal((html.match(/these typed lines are not approved yet/g) || []).length, 40);
assert.equal(html.includes("<img"), false);
assert.equal(html.includes("<svg"), false);
assert.equal(/\bEnter\b/.test(html), false);
assert.equal(/\bShift\b/.test(html), false);
assert.equal(/read\s*write/i.test(html), false);
assert.equal(html.includes("/agent/"), false);
assert.equal(html.includes("@page { size: A4"), true);
assert.equal(html.includes("page-break-after: always"), true);

const engineFile = path.resolve(root, "../../oo-lessons-try/engine.js");
assert.equal(fs.existsSync(engineFile), true, "NOT FOUND engine");
const OO = loadEngineFile(engineFile);

for (const page of pages) {
  assert.equal(page.file.startsWith("/"), true);
  assert.equal(fs.existsSync(page.file), true, page.id);
  const chosen = lessonCandidates(page.id).find((item) => fs.existsSync(item));
  assert.equal(page.file, chosen, page.id + " did not use the first existing lesson file");
  const raw = JSON.parse(fs.readFileSync(page.file, "utf8"));
  const api = OO.createLesson(OO.compileLesson(raw));
  for (const stageId of ["practice", "challenge"]) {
    const stage = api.STAGES.find((item) => item.id === stageId);
    const got = page[stageId].lines.map((line) => line.text);
    const expected = stage.lines.map((line) => typedFromKeys(api.flatten(line).map((step) => step.key)));
    assert.deepEqual(got, expected, page.id + " " + stageId);
    assert.equal(page[stageId].name, stage.name);
  }
  const titleParts = raw.title.split(" · ");
  assert.equal(page.country, titleParts[1], page.id);
  assert.equal(page.friend, titleParts[2], page.id);
  assert.equal(page.sound, SOUNDS[page.n - 1]);
  const sheet = html.slice(html.indexOf('id="' + page.id + '"'), html.indexOf("</article>", html.indexOf('id="' + page.id + '"')));
  assert.equal(sheet.includes(">" + page.country + " · " + page.friend + "<"), true, page.id);
  assert.equal((sheet.match(/class="draft-flag">DRAFT/g) || []).length, 1);
  const ghosts = sheet.match(/class="ghost"/g) || [];
  assert.equal(ghosts.length, page.forms.length * 6, page.id + " trace count");
  for (const form of page.forms) {
    const cap = (sheet.match(new RegExp('class="ghost" data-trace="' + form.capital + '"', "g")) || []).length;
    const low = (sheet.match(new RegExp('class="ghost" data-trace="' + form.lower + '"', "g")) || []).length;
    assert.equal(cap, 3, page.id + " " + form.capital);
    assert.equal(low, 3, page.id + " " + form.lower);
  }
  for (const line of page.practice.lines.concat(page.challenge.lines)) {
    assert.equal(sheet.includes('data-typed="' + line.text + '"'), true, page.id + " " + line.text);
  }
  assert.deepEqual(page.questions.map((question) => question.stem), QUESTION_STEMS);
}

assert.deepEqual(pages[0].forms, [{ capital: "F", lower: "f" }]);
assert.deepEqual(pages[9].forms, [{ capital: "TH", lower: "th" }]);
assert.deepEqual(pages[15].forms, [{ capital: "A", lower: "a" }]);
assert.deepEqual(pages[31].forms, [{ capital: "QU", lower: "qu" }]);
assert.deepEqual(pages[34].forms, [{ capital: "OO", lower: "oo" }]);
assert.deepEqual(pages[35].forms, [{ capital: "OO", lower: "oo" }]);
assert.equal(pages[34].sound, "short oo");
assert.equal(pages[35].sound, "long oo");
assert.deepEqual(pages[37].forms, [{ capital: "OU", lower: "ou" }, { capital: "OW", lower: "ow" }]);
assert.deepEqual(pages[39].forms, [{ capital: "X", lower: "x" }]);
assert.equal(pages[0].practice.lines[0].text, "fff ff fff ff");
assert.equal(pages[36].practice.lines[0].text, "Can the hawk yawn at dawn?");
assert.equal(pages[0].questions[1].about, "fff");
assert.equal(pages[12].country, "Rio de Janeiro");
assert.equal(pages[12].friend, "Rafael");
assert.equal(pages[0].country, "France");
assert.equal(pages[0].friend, "François");

assert.equal(fs.existsSync(pdfPath), true, "NOT FOUND oo-worksheets-DRAFT.pdf");
const pdf = fs.readFileSync(pdfPath);
assert.equal(pdf.length < 10 * 1024 * 1024, true, "pdf is " + pdf.length + " bytes");
const pdfPages = (pdf.toString("latin1").match(/\/Type\s*\/Page(?!s)/g) || []).length;
assert.equal(pdfPages, 40, "pdf pages " + pdfPages);

console.log("worksheet tests passed");
console.log("engine", bundle.engine);
console.log("sources", [...new Set(pages.map((page) => page.source))].join(", "));
