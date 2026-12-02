/* Draft worksheets for the 40 letter lessons.
   Typed lines come from Practice and Challenge in the lesson JSON.
   Lessons data: ../lessons/data/<id>.json, else ../../oo-lessons-try/data/.
   Keys are read with the lesson engine so the line is the one the student typed. */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const SOUNDS = [
  "f", "short a", "t", "c", "j", "h", "short i", "s", "k", "th",
  "d", "n", "r", "short e", "ee", "a-e", "i-e", "sh", "ch", "short o",
  "o-e", "l", "p", "short u", "g", "u-e", "m", "b", "w", "wh",
  "v", "qu", "y", "z", "short oo", "long oo", "aw", "ou/ow", "ng", "x"
];

const UPPER = {
  a: "A", b: "B", c: "C", d: "D", e: "E", f: "F", g: "G", h: "H", i: "I",
  j: "J", k: "K", l: "L", m: "M", n: "N", o: "O", p: "P", q: "Q", r: "R",
  s: "S", t: "T", u: "U", v: "V", w: "W", x: "X", y: "Y", z: "Z"
};

export const QUESTION_STEMS = [
  "Ask the student to write this practice line one more time.",
  "Ask the student to point to this in the lines they typed today.",
  "Ask the student to read this challenge line, then write it once."
];

export function lessonId(n) {
  return "L" + String(n).padStart(2, "0");
}

export function lessonNumber(id) {
  return Number(String(id).slice(1));
}

export function lessonCandidates(id) {
  return [
    path.resolve(here, "../lessons/data", id + ".json"),
    path.resolve(here, "../../oo-lessons-try/data", id + ".json")
  ];
}

export function engineCandidates() {
  return [
    path.resolve(here, "../lessons/engine.js"),
    path.resolve(here, "../../oo-lessons-try/engine.js")
  ];
}

export function sourceLabel(file) {
  const norm = String(file).split(path.sep).join("/");
  const base = path.basename(file);
  if (norm.includes("/oo-game-try/lessons/data/")) return "lessons/data/" + base;
  if (norm.includes("/oo-lessons-try/data/")) return "oo-lessons-try/data/" + base + " (fallback)";
  return "NOT FOUND";
}

function engineLabel(file) {
  const norm = String(file).split(path.sep).join("/");
  if (norm.endsWith("/oo-game-try/lessons/engine.js")) return "lessons/engine.js";
  if (norm.endsWith("/oo-lessons-try/engine.js")) return "oo-lessons-try/engine.js";
  return "NOT FOUND";
}

export function loadEngine() {
  const file = engineCandidates().find((item) => fs.existsSync(item));
  if (!file) return null;
  const context = { console, window: {}, globalThis: {} };
  context.window = context;
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(file, "utf8"), context);
  if (!context.OO || typeof context.OO.compileLesson !== "function") return null;
  return { OO: context.OO, file, label: engineLabel(file) };
}

export function upperSpell(spell) {
  return [...spell].map((ch) => {
    if (!UPPER[ch]) throw new Error("NOT FOUND upper form for " + spell);
    return UPPER[ch];
  }).join("");
}

export function formsForSound(sound) {
  let spells;
  if (sound.includes("/")) spells = sound.split("/");
  else if (sound === "short oo" || sound === "long oo") spells = ["oo"];
  else if (/^[a-z]-[a-z]$/.test(sound)) spells = [sound[0]];
  else if (/^short [aeiou]$/.test(sound)) spells = [sound.slice(-1)];
  else if (/^[a-z]{1,2}$/.test(sound)) spells = [sound];
  else throw new Error("NOT FOUND letter form for " + sound);
  return spells.map((spell) => {
    if (!/^[a-z]{1,2}$/.test(spell)) throw new Error("NOT FOUND letter form for " + sound);
    return { capital: upperSpell(spell), lower: spell };
  });
}

/* What the student actually produced. Shift makes the next letter a capital.
   A space key is one space. Period and ? are the keys themselves. */
export function typedFromKeys(keys) {
  let shift = false;
  let out = "";
  for (const key of keys) {
    if (key === "Shift") {
      if (shift) throw new Error("Shift twice in a row");
      shift = true;
      continue;
    }
    if (key === " ") {
      if (shift) throw new Error("Shift before space");
      out += " ";
      continue;
    }
    if (key === "." || key === "?") {
      if (shift && key === ".") throw new Error("Shift before period");
      out += key;
      shift = false;
      continue;
    }
    if (!/^[a-z]$/.test(key)) throw new Error("Unexpected key " + key);
    out += shift ? UPPER[key] : key;
    shift = false;
  }
  if (shift) throw new Error("Shift at the end of a line");
  return out;
}

function stageLines(api, stageId) {
  const stage = api.STAGES.find((item) => item.id === stageId);
  if (!stage || stage.kind !== "type" || !Array.isArray(stage.lines) || !stage.lines.length) {
    return null;
  }
  return {
    id: stage.id,
    name: stage.name,
    lines: stage.lines.map((line) => {
      const keys = api.flatten(line).map((step) => step.key);
      return { text: typedFromKeys(keys), keys };
    })
  };
}

function wholeWords(text) {
  return (String(text).match(/[A-Za-z]+/g) || []);
}

function pictureWords(raw) {
  const words = [];
  const take = (list) => {
    if (!Array.isArray(list)) return;
    for (const pic of list) {
      if (pic && pic.word) words.push(String(pic.word).toLowerCase());
    }
  };
  for (const stage of raw.stages || []) take(stage.pictures);
  for (const list of Object.values(raw.pictures || {})) take(list);
  return words;
}

export function teacherQuestions(practice, challenge, forms) {
  const focus = new Set(forms.flatMap((form) => [...form.lower]));
  const chunks = [];
  for (const line of practice.concat(challenge)) {
    for (const word of wholeWords(line.text)) {
      if (word.length >= 2) chunks.push(word);
    }
  }
  let pointed = forms[0].lower;
  if (chunks.length) {
    const rank = (word) => {
      const hit = [...word.toLowerCase()].some((ch) => focus.has(ch)) ? 1 : 0;
      return hit * 1000 + word.length;
    };
    chunks.sort((a, b) => rank(b) - rank(a) || (a < b ? -1 : a > b ? 1 : 0));
    pointed = chunks[0];
  }
  return [
    { stem: QUESTION_STEMS[0], about: practice[0].text },
    { stem: QUESTION_STEMS[1], about: pointed },
    { stem: QUESTION_STEMS[2], about: challenge[0].text }
  ];
}

function placeFromTitle(title) {
  const parts = String(title || "").split(" · ");
  if (parts.length < 4) return { country: "NOT FOUND", friend: "NOT FOUND" };
  return { country: parts[1], friend: parts[2] };
}

export function buildPage(raw, api, file) {
  const id = raw.id;
  const n = lessonNumber(id);
  const sound = SOUNDS[n - 1];
  if (!sound) throw new Error("NOT FOUND sound for " + id);
  const practice = stageLines(api, "practice");
  const challenge = stageLines(api, "challenge");
  if (!practice) throw new Error(id + " practice lines NOT FOUND");
  if (!challenge) throw new Error(id + " challenge lines NOT FOUND");
  const forms = formsForSound(sound);
  const place = placeFromTitle(raw.title);
  const questions = teacherQuestions(practice.lines, challenge.lines, forms);
  return {
    id,
    n,
    title: raw.title || "",
    country: place.country,
    friend: place.friend,
    sound,
    answerKey: raw.answerKey || "",
    allowedLetters: raw.allowedLetters || "",
    forms,
    practice,
    challenge,
    questions,
    pictures: pictureWords(raw),
    file,
    source: sourceLabel(file)
  };
}

export function loadPages() {
  const engine = loadEngine();
  if (!engine) throw new Error("NOT FOUND lesson engine");
  const pages = [];
  for (let n = 1; n <= 40; n += 1) {
    const id = lessonId(n);
    const file = lessonCandidates(id).find((item) => fs.existsSync(item));
    if (!file) throw new Error("NOT FOUND " + id + " lesson json");
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    if (raw.id !== id) throw new Error(file + " is " + raw.id + ", not " + id);
    const api = engine.OO.createLesson(engine.OO.compileLesson(raw));
    pages.push(buildPage(raw, api, file));
  }
  return { pages, engine: engine.label };
}

function lettersOf(text) {
  return [...String(text)].filter((ch) => /[A-Za-z]/.test(ch)).map((ch) => ch.toLowerCase());
}

function aboutIsTyped(about, lines) {
  if (lines.some((line) => line.text === about)) return true;
  if (!/^[A-Za-z]+$/.test(about)) return false;
  const re = new RegExp("(?:^|[^A-Za-z])" + about + "(?:[^A-Za-z]|$)");
  return lines.some((line) => re.test(line.text));
}

export function checkPages(pages) {
  const errors = [];
  if (pages.length !== 40) errors.push("expected 40 pages, got " + pages.length);
  let learned = new Set();
  pages.forEach((page, index) => {
    const id = page.id;
    if (id !== lessonId(index + 1)) errors.push("page order " + id);
    const allowed = new Set(page.allowedLetters);
    for (const ch of learned) {
      if (!allowed.has(ch)) errors.push(id + " dropped learned letter " + ch);
    }
    learned = allowed;
    const n = page.n;
    if (page.country === "NOT FOUND" || page.friend === "NOT FOUND") {
      errors.push(id + " country or friend NOT FOUND");
    }
    if (!page.forms.length) errors.push(id + " has no letter to trace");
    for (const ch of lettersOf(page.answerKey)) {
      const covered = page.forms.some((form) => form.lower.includes(ch));
      if (!covered) errors.push(id + " trace misses answer key " + ch);
    }
    for (const form of page.forms) {
      for (const ch of lettersOf(form.capital + form.lower)) {
        if (!allowed.has(ch)) errors.push(id + " trace uses unlearned " + ch);
      }
      if (form.capital !== upperSpell(form.lower)) errors.push(id + " capital mismatch " + form.capital);
    }
    const lines = page.practice.lines.concat(page.challenge.lines);
    if (page.practice.name !== "Practice") errors.push(id + " practice name " + page.practice.name);
    if (page.challenge.name !== "Challenge") errors.push(id + " challenge name " + page.challenge.name);
    for (const line of lines) {
      if (typedFromKeys(line.keys) !== line.text) errors.push(id + " typed text drifted");
      for (const key of line.keys) {
        if (key === " ") continue;
        if (key === ".") {
          if (n < 13) errors.push(id + " period before L13");
          continue;
        }
        if (key === "Shift" || key === "?") {
          if (n < 37) errors.push(id + " " + key + " before L37");
          continue;
        }
        if (!/^[a-z]$/.test(key) || !allowed.has(key)) errors.push(id + " unlearned key " + key);
      }
      for (const ch of line.text) {
        if (ch === " " || ch === "." || ch === "?") continue;
        const lower = ch.toLowerCase();
        if (!UPPER[lower] || !allowed.has(lower)) errors.push(id + " unlearned letter " + ch);
        if (ch !== lower && n < 37) errors.push(id + " capital before Shift lesson: " + ch);
      }
      if (n < 13 && line.text.includes(".")) errors.push(id + " period in text");
      if (n < 37 && line.text.includes("?")) errors.push(id + " question mark in text");
    }
    if (page.questions.length !== 3) errors.push(id + " question count");
    page.questions.forEach((question, qi) => {
      if (question.stem !== QUESTION_STEMS[qi]) errors.push(id + " question stem changed");
      if (!aboutIsTyped(question.about, lines)) errors.push(id + " question is not about a typed line: " + question.about);
      for (const ch of lettersOf(question.about)) {
        if (!allowed.has(ch)) errors.push(id + " question quotes unlearned " + ch);
      }
    });
    const typedWhole = new Set();
    for (const line of lines) {
      for (const word of wholeWords(line.text)) typedWhole.add(word.toLowerCase());
    }
    for (const word of page.pictures) {
      const inTyped = typedWhole.has(word);
      const inQuestion = page.questions.some((question) => wholeWords(question.about).some((item) => item.toLowerCase() === word));
      if (!inTyped && inQuestion) errors.push(id + " question uses picture word " + word);
    }
  });
  const last = pages[pages.length - 1];
  if (last && last.allowedLetters.indexOf("x") < 0) errors.push("L40 allowed letters are missing x");
  return errors;
}

function esc(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function letterBlock(form) {
  const cap = esc(form.capital);
  const low = esc(form.lower);
  const ghosts = (letters) => '<div class="ghosts">'
    + '<span class="ghost" data-trace="' + letters + '">' + letters + "</span>"
    + '<span class="ghost" data-trace="' + letters + '">' + letters + "</span>"
    + '<span class="ghost" data-trace="' + letters + '">' + letters + "</span>"
    + "</div>";
  return ""
    + '<div class="pair">'
    + '<p class="model" data-trace="' + cap + '">' + cap + "</p>"
    + '<p class="times">× 3</p>'
    + ghosts(cap)
    + "</div>"
    + '<div class="pair">'
    + '<p class="model" data-trace="' + low + '">' + low + "</p>"
    + '<p class="times">× 3</p>'
    + ghosts(low)
    + "</div>";
}

function lineList(lines) {
  return "<ol>" + lines.map((line, index) => {
    const text = esc(line.text);
    return '<li class="row"><span class="n">' + (index + 1) + "</span>"
      + '<div><p class="line" data-typed="' + text + '">' + text + "</p>"
      + '<div class="write"></div></div></li>';
  }).join("") + "</ol>";
}

function sheetHtml(page) {
  const forms = page.forms.map(letterBlock).join("");
  const questions = page.questions.map((question, index) => {
    const about = esc(question.about);
    return "<li><p class=\"stem\">" + (index + 1) + ". " + esc(question.stem) + "</p>"
      + '<p class="about" data-about="' + about + '">' + about + "</p>"
      + '<div class="write"></div></li>';
  }).join("");
  return ""
    + '<article class="sheet" id="' + page.id + '" data-id="' + page.id + '" data-forms="' + page.forms.length + '" data-source="' + esc(page.source) + '" data-letters="' + esc(page.allowedLetters) + '">'
    + '<header class="banner">'
    + '<p class="draft-flag">DRAFT</p>'
    + '<p class="brand">Operation Override</p>'
    + '<p class="lesson-no">' + page.id + "</p>"
    + "</header>"
    + '<p class="place">' + esc(page.country) + " · " + esc(page.friend) + "</p>"
    + '<p class="sound">Sound · ' + esc(page.sound) + "</p>"
    + '<section class="letters" aria-label="Trace the letter">' + forms + "</section>"
    + "<section><h2>" + esc(page.practice.name) + "</h2>" + lineList(page.practice.lines) + "</section>"
    + "<section><h2>" + esc(page.challenge.name) + "</h2>" + lineList(page.challenge.lines) + "</section>"
    + '<section class="teacher"><h2>Teacher questions</h2>'
    + '<p class="hint">Only about the lines typed today.</p><ol>' + questions + "</ol>"
    + '<p class="sign">Teacher signature <span class="rule"></span> Date <span class="rule short"></span></p>'
    + "</section>"
    + '<footer class="foot"><p>DRAFT · these typed lines are not approved yet</p>'
    + "<p>" + esc(page.source) + "</p></footer>"
    + "</article>";
}

const CSS = `
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  background: #d4d4d0;
  color: #161616;
  font-family: "Noto Sans", "Liberation Sans", sans-serif;
}
.noprint {
  max-width: 210mm;
  margin: 6mm auto;
  padding: 0 4mm;
  font-size: 11pt;
  line-height: 1.4;
}
.noprint button, .noprint a { color: #111; font: inherit; }
.jumps a { margin-right: 0.6em; text-decoration: none; border-bottom: 1px solid #888; }
@page { size: A4; margin: 0; }
.sheet {
  width: 210mm;
  height: 297mm;
  padding: 8mm 10mm 7mm;
  background: #fff;
  color: #161616;
  position: relative;
  overflow: hidden;
  page-break-after: always;
  break-after: page;
}
.sheet:last-child { page-break-after: auto; break-after: auto; }
.banner {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 4mm;
  border-bottom: 2px solid #161616;
  padding-bottom: 1.4mm;
}
.draft-flag {
  margin: 0;
  border: 2px solid #161616;
  font-weight: 800;
  letter-spacing: 0.16em;
  font-size: 11pt;
  padding: 0 2.2mm;
  line-height: 1.35;
}
.brand { margin: 0; font-size: 11pt; letter-spacing: 0.04em; }
.lesson-no { margin: 0; font-weight: 700; font-size: 12pt; }
.place { margin: 2.2mm 0 0; font-size: 18pt; font-weight: 700; line-height: 1.15; }
.sound { margin: 0.4mm 0 1.2mm; font-size: 12pt; }
.letters { margin: 0 0 1mm; }
.pair {
  display: grid;
  grid-template-columns: 38mm 14mm 1fr;
  align-items: end;
  column-gap: 2mm;
  margin: 0 0 1.2mm;
}
.model, .ghost {
  font-family: "Noto Serif", "Times New Roman", Times, serif;
  font-weight: 700;
  font-variant-ligatures: none;
  font-feature-settings: "liga" 0, "calt" 0;
  line-height: 0.82;
}
.model {
  margin: 0;
  font-size: 46pt;
  color: #161616;
  border-bottom: 1px solid #9a9a9a;
  padding: 0 1mm 0.6mm;
}
.ghosts {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  border-bottom: 1px solid #b5b5b5;
  min-height: 16mm;
  padding: 0 4mm 0.4mm;
}
.ghost { font-size: 36pt; color: #8a8a8a; }
.times {
  margin: 0;
  align-self: center;
  font-size: 9pt;
  letter-spacing: 0.04em;
  color: #444;
  text-align: center;
}
.sheet[data-forms="2"] .model { font-size: 30pt; }
.sheet[data-forms="2"] .ghost { font-size: 24pt; }
.sheet[data-forms="2"] .ghosts { min-height: 11mm; }
.sheet[data-forms="2"] .pair { grid-template-columns: 28mm 12mm 1fr; margin-bottom: 0.5mm; }
h2 {
  margin: 1.6mm 0 1mm;
  font-size: 10.5pt;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border-bottom: 1px solid #161616;
  line-height: 1.3;
}
ol { list-style: none; margin: 0; padding: 0; }
.row {
  display: grid;
  grid-template-columns: 7mm 1fr;
  column-gap: 1.5mm;
  margin: 0 0 0.7mm;
}
.n { font-size: 9pt; color: #333; padding-top: 0.4mm; }
.line, .about {
  margin: 0;
  font-family: "JetBrains Mono", "Noto Sans Mono", ui-monospace, monospace;
  font-variant-ligatures: none;
  font-feature-settings: "liga" 0, "calt" 0;
  font-size: 11.5pt;
  line-height: 1.25;
  letter-spacing: 0;
}
.write {
  height: 6.2mm;
  border-bottom: 1px solid #222;
  margin-top: 0.3mm;
}
.teacher { margin-top: 1mm; }
.hint { margin: 0 0 1mm; font-size: 9.5pt; color: #333; }
.teacher li { margin: 0 0 0.8mm; }
.stem { margin: 0; font-size: 10pt; line-height: 1.25; }
.about { margin-top: 0.3mm; }
.sign { margin: 1.4mm 0 0; font-size: 11pt; }
.sign .rule {
  display: inline-block;
  width: 62mm;
  border-bottom: 1px solid #161616;
  height: 0.85em;
  vertical-align: baseline;
  margin: 0 4mm 0 1mm;
}
.sign .rule.short { width: 36mm; margin-right: 0; }
.foot {
  display: flex;
  justify-content: space-between;
  gap: 4mm;
  margin-top: 2mm;
  padding-top: 1.2mm;
  border-top: 1px solid #161616;
  font-size: 8pt;
  line-height: 1.3;
}
.foot p { margin: 0; }
@media screen {
  .sheet { margin: 0 auto 8mm; box-shadow: 0 1px 8px rgba(0, 0, 0, 0.28); }
}
@media screen and (max-width: 820px) {
  .sheet { zoom: 0.45; margin: 0 auto 2mm; }
  .noprint { max-width: none; }
}
@media print {
  body { background: #fff; }
  .noprint { display: none !important; }
  .sheet { margin: 0; box-shadow: none; }
  .model, .ghost, .line, .about { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
`;

export function renderHtml(bundle) {
  const pages = bundle.pages;
  const jumps = pages.map((page) => '<a href="#' + page.id + '">' + page.id + "</a>").join("");
  const sheets = pages.map(sheetHtml).join("\n");
  const engine = esc(bundle.engine || "NOT FOUND");
  return "<!DOCTYPE html>\n"
    + '<html lang="en" translate="no">\n'
    + "<head>\n"
    + '<meta charset="utf-8">\n'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
    + "<title>Operation Override worksheets (DRAFT)</title>\n"
    + "<style>\n" + CSS + "</style>\n"
    + "</head>\n"
    + "<body>\n"
    + '<div class="noprint">\n'
    + "<p><strong>DRAFT.</strong> One A4 page for each of the 40 letters. "
    + "The typed lines are not approved yet. Print this page, or open "
    + '<a href="oo-worksheets-DRAFT.pdf">oo-worksheets-DRAFT.pdf</a>.</p>\n'
    + "<p>Built from lesson files. Engine: " + engine + ". "
    + "Where <code>lessons/data</code> is missing, the page uses <code>oo-lessons-try/data</code>.</p>\n"
    + '<p><button type="button" onclick="window.print()">Print</button></p>\n'
    + '<p class="jumps">' + jumps + "</p>\n"
    + "</div>\n"
    + sheets + "\n"
    + "</body>\n</html>\n";
}
