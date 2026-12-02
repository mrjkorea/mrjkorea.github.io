import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import {
  BOOKLET_PAGES,
  SOUNDS,
  SUBTITLE,
  WRITE_SQUARES,
  checkBook,
  formsForSound,
  isRealEntry,
  isRealToken,
  lessonPdfPage,
  loadBook,
  loadDictionary,
  parseCsv,
  pickWords,
  renderHtml,
  reviewPdfPage,
  scriptFile
} from "../render.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const htmlPath = path.join(root, "index.html");
const pdfPath = path.join(root, "operation-override-booklet.pdf");
const colorPath = path.join(root, "operation-override-booklet-color.pdf");
const grayPath = path.join(root, "operation-override-booklet-grayscale.pdf");
const draftPath = path.join(root, "oo-worksheets-DRAFT.pdf");

const book = loadBook();
const html = fs.readFileSync(htmlPath, "utf8");
const dict = loadDictionary();

assert.equal(book.lessons.length, 40);
assert.deepEqual(book.lessons.map((lesson) => lesson.id), Array.from({ length: 40 }, (_, i) => "L" + String(i + 1).padStart(2, "0")));
assert.deepEqual(SOUNDS, [
  "f", "short a", "t", "c", "j", "h", "short i", "s", "k", "th",
  "d", "n", "r", "short e", "ee", "a-e", "i-e", "sh", "ch", "short o",
  "o-e", "l", "p", "short u", "g", "u-e", "m", "b", "w", "wh",
  "v", "qu", "y", "z", "short oo", "long oo", "aw", "ou/ow", "ng", "x"
]);
assert.equal(html, renderHtml(book));
assert.deepEqual(checkBook(book), []);

assert.equal((html.match(/class="sheet cover"/g) || []).length, 1);
assert.equal((html.match(/class="sheet contents"/g) || []).length, 1);
assert.equal((html.match(/class="sheet country"/g) || []).length, 40);
assert.equal((html.match(/class="sheet review"/g) || []).length, 10);
assert.equal(html.includes("<h1>Operation Override</h1>"), true);
assert.equal(html.includes(SUBTITLE), true);
assert.equal(html.includes("art/balloon-map.webp"), true);
assert.equal(fs.existsSync(path.join(root, "art", "balloon-map.webp")), true);
assert.equal(/teacher/i.test(html), false);
assert.equal(html.includes("Teacher signature"), false);
assert.equal(html.includes("@page { size: A4"), true);
assert.equal(html.includes("page-break-after: always"), true);
assert.equal(html.includes("/agent/"), false);

const script = fs.readFileSync(scriptFile(), "utf8");
const rows = parseCsv(script);
const countries = new Set();

for (const lesson of book.lessons) {
  assert.equal(lesson.file.startsWith("/"), true);
  assert.equal(fs.existsSync(lesson.file), true, lesson.id);
  const raw = JSON.parse(fs.readFileSync(lesson.file, "utf8"));
  const parts = raw.title.split(" · ");
  assert.equal(lesson.country, parts[1], lesson.id);
  assert.equal(lesson.friend, parts[2], lesson.id);
  assert.equal(lesson.sound, SOUNDS[lesson.n - 1], lesson.id);
  assert.deepEqual(lesson.forms, formsForSound(lesson.sound), lesson.id);
  assert.equal(countries.has(lesson.country), false, lesson.country);
  countries.add(lesson.country);
  assert.equal(lesson.words.length <= 5, true, lesson.id);
  assert.equal(lesson.words.length >= 1, true, lesson.id);
  const friendPath = path.resolve(root, lesson.friendSrc);
  assert.equal(fs.existsSync(friendPath), true, lesson.friendSrc);
  assert.equal(friendPath.endsWith("/friend.webp"), true, lesson.friendSrc);

  const fromScript = rows
    .filter((row) => row[1] === lesson.folder && String(row[2] || "").includes(".hist."))
    .sort((a, b) => (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0))
    .map((row) => row[5]);
  assert.deepEqual(lesson.facts, fromScript, lesson.id + " history");
  assert.equal(lesson.facts.length >= 1, true, lesson.id);

  const start = html.indexOf('id="' + lesson.id + '"');
  const end = html.indexOf("</article>", start);
  const sheet = html.slice(start, end);
  assert.equal((sheet.match(/class="fact"/g) || []).length, lesson.facts.length, lesson.id);
  assert.equal((sheet.match(/class="translate"/g) || []).length, lesson.facts.length, lesson.id + " translate");
  for (const fact of lesson.facts) assert.equal(sheet.includes(fact), true, lesson.id + " " + fact);
  assert.equal(sheet.includes(lesson.country), true, lesson.id);
  assert.equal(sheet.includes(lesson.friend), true, lesson.id);
  assert.equal(sheet.includes(lesson.friendSrc), true, lesson.id);
  const traceCells = sheet.match(/data-trace="/g) || [];
  assert.equal(traceCells.length, lesson.forms.length * WRITE_SQUARES * 2, lesson.id + " write slots");
  const dotted = sheet.match(/data-model="dotted"/g) || [];
  assert.equal(dotted.length, lesson.forms.length * 2, lesson.id + " trace models");
  for (const form of lesson.forms) {
    const cap = (sheet.match(new RegExp('data-trace="' + form.capital + '"', "g")) || []).length;
    const low = (sheet.match(new RegExp('data-trace="' + form.lower + '"', "g")) || []).length;
    assert.equal(cap, WRITE_SQUARES, lesson.id + " " + form.capital);
    assert.equal(low, WRITE_SQUARES, lesson.id + " " + form.lower);
  }
  assert.equal((sheet.match(/<li /g) || []).length, lesson.words.length, lesson.id);
  assert.equal(lesson.words.length, 5, lesson.id);
  const nonsense = lesson.words.filter((word) => word.source === "nonsense");
  if (lesson.realCount >= 5) assert.equal(nonsense.length, 0, lesson.id + " made-up word");
  else assert.equal(nonsense.length, 5 - lesson.realCount, lesson.id);
  for (const word of lesson.words) {
    assert.equal(sheet.includes('data-word="' + word.text + '"'), true, lesson.id + " " + word.text);
    if (word.source === "real") assert.equal(isRealEntry(word.text, dict), true, lesson.id + " " + word.text);
  }
  assert.equal((sheet.match(/data-sound-word="/g) || []).length, 6, lesson.id + " sound pictures");
  const seen = new Set();
  for (const group of lesson.soundGroups) {
    for (const word of group.words) {
      assert.equal(/^[a-z]+$/.test(word), true, lesson.id + " " + word);
      assert.equal(isRealToken(word, dict), true, lesson.id + " picture " + word);
      assert.equal(seen.has(word), false, lesson.id + " repeats " + word);
      seen.add(word);
    }
  }
  for (const word of lesson.words) {
    assert.equal(seen.has(word.text), false, lesson.id + " repeats " + word.text);
    seen.add(word.text);
  }
  assert.equal(seen.has("eggwhisk"), false);
  if (lesson.n === 17) assert.deepEqual(lesson.soundGroups[0].words, ["ice", "iron", "icicle"]);
  if (lesson.n === 24) assert.deepEqual(lesson.soundGroups[0].words, ["umbrella", "umpire", "underwear"]);
  if (lesson.n === 25) assert.deepEqual(lesson.words.map((word) => word.text), ["got", "log", "gas", "tag", "fig"]);
  if (lesson.n === 26) assert.deepEqual(lesson.words.map((word) => word.text), ["use", "cue", "cute", "fuse", "duke"]);
  if (lesson.n === 29) assert.deepEqual(lesson.soundGroups[1].words, ["sidewalk", "seaweed", "kiwi"]);
  if (lesson.n === 33) assert.deepEqual(lesson.soundGroups[1].words, ["crayon", "kayak", "canyon"]);
  assert.equal(sheet.includes(lesson.historySrc), true, lesson.id + " history");
  assert.equal(sheet.includes('class="who-name"'), true, lesson.id);
  assert.equal(fs.existsSync(path.resolve(root, lesson.historySrc)), true, lesson.historySrc);
  assert.equal(sheet.includes('data-page="' + lessonPdfPage(lesson.n) + '"'), true, lesson.id);
}

assert.deepEqual(book.lessons[0].forms, [{ capital: "F", lower: "f" }]);
assert.deepEqual(book.lessons[9].forms, [{ capital: "TH", lower: "th" }]);
assert.deepEqual(book.lessons[15].forms, [{ capital: "A", lower: "a" }]);
assert.deepEqual(book.lessons[31].forms, [{ capital: "QU", lower: "qu" }]);
assert.deepEqual(book.lessons[34].forms, [{ capital: "OO", lower: "oo" }]);
assert.deepEqual(book.lessons[35].forms, [{ capital: "OO", lower: "oo" }]);
assert.equal(book.lessons[34].sound, "short oo");
assert.equal(book.lessons[35].sound, "long oo");
assert.deepEqual(book.lessons[37].forms, [{ capital: "OU", lower: "ou" }, { capital: "OW", lower: "ow" }]);
assert.deepEqual(book.lessons[39].forms, [{ capital: "X", lower: "x" }]);
assert.equal(book.lessons[0].country, "France");
assert.equal(book.lessons[0].friend, "François");
assert.equal(book.lessons[12].country, "Rio de Janeiro");
assert.equal(book.lessons[12].friend, "Rafael");
assert.equal(book.lessons[0].facts[0], "Long ago, Paris was a tiny town on an island.");

const tocStart = html.indexOf('id="contents"');
const tocEnd = html.indexOf("</article>", tocStart);
const toc = html.slice(tocStart, tocEnd);
for (const lesson of book.lessons) {
  assert.equal(toc.includes('data-lesson="' + lesson.id + '"'), true, lesson.id);
  assert.equal(toc.includes(lesson.country + " · " + lesson.friend), true, lesson.id);
}
assert.equal((toc.match(/data-review="/g) || []).length, 10);
assert.equal(toc.includes("Review 1 · f, a, t, c"), true);
assert.equal(toc.includes("Review 10"), true);
assert.equal(toc.includes(">7<"), true);
assert.equal(toc.includes(">52<"), true);
for (const review of book.reviews) {
  const start = html.indexOf('id="' + review.id + '"');
  const end = html.indexOf("</article>", start);
  const sheet = html.slice(start, end);
  assert.equal(sheet.includes('class="fact"'), false, review.id);
  assert.equal(sheet.includes("history/"), false, review.id);
  assert.equal(sheet.includes('data-page="' + review.pdfPage + '"'), true, review.id);
  const lessons = book.lessons.filter((lesson) => lesson.n > review.after - 4 && lesson.n <= review.after);
  assert.equal(lessons.length, 4, review.id);
  for (const lesson of lessons) {
    assert.equal(sheet.includes('data-lesson="' + lesson.id + '"'), true, review.id);
    for (const group of lesson.soundGroups) {
      for (const word of group.words) {
        assert.equal(sheet.includes('data-sound-word="' + word + '"'), true, review.id + " " + word);
      }
    }
    for (const word of lesson.words) {
      assert.equal(sheet.includes('data-word="' + word.text + '"'), true, review.id + " " + word.text);
    }
    for (const form of lesson.forms) {
      const cap = (sheet.match(new RegExp('data-trace="' + form.capital + '"', "g")) || []).length;
      assert.equal(cap >= WRITE_SQUARES, true, review.id + " " + form.capital);
    }
  }
}
assert.equal(lessonPdfPage(1), 3);
assert.equal(lessonPdfPage(4), 6);
assert.equal(reviewPdfPage(1), 7);
assert.equal(lessonPdfPage(5), 8);
assert.equal(lessonPdfPage(20), 26);
assert.equal(lessonPdfPage(40), 51);
assert.equal(reviewPdfPage(10), 52);
assert.equal(BOOKLET_PAGES, 52);
assert.equal(book.lessons[0].pdfPage, 3);
assert.equal(book.lessons[39].pdfPage, 51);
assert.equal(book.reviews[0].pdfPage, 7);
assert.equal(book.reviews[9].pdfPage, 52);

const coverStart = html.indexOf('<article class="sheet cover"');
const coverEnd = html.indexOf("</article>", coverStart);
const cover = html.slice(coverStart, coverEnd);
assert.equal(cover.includes("<h1>Operation Override</h1>"), true);
assert.equal(cover.includes(SUBTITLE), true);
assert.equal(cover.includes("Name:"), true);
assert.equal(cover.includes('class="name-rule"'), true);
assert.equal((cover.match(/<i class="keycap/g) || []).length, 4);
assert.equal(cover.includes('class="drone"'), true);
assert.equal(cover.includes("art/drone.webp"), true);
assert.equal(fs.existsSync(path.join(root, "art", "drone.webp")), true);
const coverText = cover.replace(/<[^>]+>/g, " ").replace(/Operation Override/g, "").replace(SUBTITLE, "").replace(/Name:/g, "");
assert.equal(coverText.replace(/[^A-Za-z]/g, ""), "FATC", JSON.stringify(coverText));

assert.equal(isRealToken("fff", dict), false);
assert.equal(isRealToken("ff", dict), false);
assert.equal(isRealToken("fan", dict), true);
assert.equal(isRealEntry("chili pepper", dict), true);
const padded = pickWords(["fff", "ff", "fan"], "France", "François", dict);
assert.deepEqual(padded.dropped, ["fff", "ff"]);
assert.deepEqual(padded.words.map((word) => word.text), ["fan", "France", "François"]);
assert.equal(padded.realCount, 1);
const full = pickWords(["fan", "boat", "moon", "tree", "fork", "fff"], "France", "François", dict);
assert.equal(full.words.length, 5);
assert.equal(full.words.some((word) => word.source === "name"), false);
assert.deepEqual(full.dropped, ["fff"]);
const four = pickWords(["fan", "boat", "moon", "tree"], "France", "François", dict);
assert.deepEqual(four.words.map((word) => word.text), ["fan", "boat", "moon", "tree", "France"]);

const droppedList = book.dropped.map((item) => item.id + " " + item.word);
assert.equal(droppedList.some((line) => /fff|ff /.test(line)), false);
console.log("dropped", droppedList.length ? droppedList.join("; ") : "none");

assert.equal(fs.existsSync(pdfPath), true, "NOT FOUND operation-override-booklet.pdf");
assert.equal(fs.existsSync(colorPath), true, "NOT FOUND operation-override-booklet-color.pdf");
assert.equal(fs.existsSync(grayPath), true, "NOT FOUND operation-override-booklet-grayscale.pdf");
const pdf = fs.readFileSync(pdfPath);
const colorPdf = fs.readFileSync(colorPath);
const grayPdf = fs.readFileSync(grayPath);
const md5 = (buf) => createHash("md5").update(buf).digest("hex");
assert.equal(pdf.length < 25 * 1024 * 1024, true, "pdf is " + pdf.length + " bytes");
assert.equal(colorPdf.length < 25 * 1024 * 1024, true, "color pdf is " + colorPdf.length + " bytes");
assert.equal(grayPdf.length < 25 * 1024 * 1024, true, "gray pdf is " + grayPdf.length + " bytes");
assert.equal(md5(pdf), md5(colorPdf));
const pdfPages = (pdf.toString("latin1").match(/\/Type\s*\/Page(?!s)/g) || []).length;
const colorPages = (colorPdf.toString("latin1").match(/\/Type\s*\/Page(?!s)/g) || []).length;
const grayPages = (grayPdf.toString("latin1").match(/\/Type\s*\/Page(?!s)/g) || []).length;
assert.equal(pdfPages, BOOKLET_PAGES, "pdf pages " + pdfPages);
assert.equal(colorPages, BOOKLET_PAGES, "color pages " + colorPages);
assert.equal(grayPages, BOOKLET_PAGES, "gray pages " + grayPages);
const grayHtml = renderHtml(book, { gray: true });
assert.equal(grayHtml.includes('<body class="gray">'), true);
assert.equal(grayHtml.includes("grayscale(1)"), true);

assert.equal(fs.existsSync(draftPath), true, "NOT FOUND oo-worksheets-DRAFT.pdf");
const draft = fs.readFileSync(draftPath);
const draftPages = (draft.toString("latin1").match(/\/Type\s*\/Page(?!s)/g) || []).length;
assert.equal(draftPages, 40, "draft pages " + draftPages);

console.log("booklet tests passed");
console.log("pdf bytes", pdf.length, "pages", pdfPages);
