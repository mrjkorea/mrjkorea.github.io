/* Operation Override booklet.
   Cover, contents, then one A4 page for each of the 40 countries.
   History lines are the spoken .hist lines in ../content/script/en.csv.
   Words come from the lesson word list and picture words.
   Friend pictures are the friend.webp stills the game shows. */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { isPatternWord, loadCommon, pickDecodable, taughtFill } from "./decode.mjs";
import { iconSvg } from "./icons.mjs";
import { SOUND_PAGES, placeLabel } from "./sounds.mjs";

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

const STOP = new Set("the a an is of and to for or with in".split(" "));

export const SUBTITLE = "A typing adventure around the world";

export function lessonId(n) {
  return "L" + String(n).padStart(2, "0");
}

export function reviewId(n) {
  return "R" + String(n).padStart(2, "0");
}

function firstExisting(paths) {
  return paths.find((item) => fs.existsSync(item)) || null;
}

export function lessonFile(id) {
  return firstExisting([
    path.resolve(here, "../lessons/data", id + ".json"),
    path.resolve(here, "../../oo-lessons-try/data", id + ".json")
  ]);
}

export function scriptFile() {
  return firstExisting([
    path.resolve(here, "../content/script/en.csv"),
    path.resolve(here, "../../oo-game-try/content/script/en.csv")
  ]);
}

export function assetsRoot() {
  return firstExisting([
    path.resolve(here, "../../operation-override/assets"),
    path.resolve(here, "../assets")
  ]);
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

export function soundLabel(sound, titleSound) {
  if (titleSound && /as in/i.test(titleSound)) return titleSound;
  return sound;
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else quoted = false;
      } else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cur);
      cur = "";
    } else if (ch === "\n") {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else if (ch !== "\r") cur += ch;
  }
  if (cur.length || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}

export function loadDictionary() {
  const file = path.join(here, "data", "words_alpha.txt.gz");
  if (!fs.existsSync(file)) throw new Error("NOT FOUND dictionary " + file);
  const text = zlib.gunzipSync(fs.readFileSync(file)).toString("utf8");
  return new Set(text.split(/\s+/).map((word) => word.toLowerCase()).filter(Boolean));
}

/* A token is a dictionary word, and not a phonics fragment such as fff or ff.
   Single letters other than a and i are fragments. */
export function isRealToken(token, dict) {
  const text = String(token).toLowerCase();
  if (!/^[a-z]+(?:-[a-z]+)*$/.test(text)) return false;
  if (text.length === 1) return text === "a" || text === "i";
  if (/^(.)\1+$/.test(text)) return false;
  if (dict.has(text)) return true;
  if (text.includes("-")) {
    const flat = text.replace(/-/g, "");
    if (flat.length > 1 && !/^(.)\1+$/.test(flat) && dict.has(flat)) return true;
    const bits = text.split("-");
    if (bits.length > 1 && bits.every((bit) => isRealToken(bit, dict))) return true;
  }
  return false;
}

export function isRealEntry(text, dict) {
  const parts = String(text).trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!parts.length) return false;
  return parts.every((part) => isRealToken(part, dict));
}

export function wordCandidates(raw) {
  const items = [];
  const push = (word) => {
    if (word == null) return;
    const text = String(word).trim();
    if (text) items.push(text);
  };
  for (const key of Object.keys(raw.words || {})) push(key);
  for (const stage of raw.stages || []) {
    for (const pic of stage.pictures || []) push(pic && pic.word);
  }
  if (raw.pictures && typeof raw.pictures === "object" && !Array.isArray(raw.pictures)) {
    for (const list of Object.values(raw.pictures)) {
      if (!Array.isArray(list)) continue;
      for (const pic of list) push(pic && pic.word);
    }
  }
  return items;
}

/* Up to five real words. Function words wait behind content words.
   Country and friend are added only when fewer than five real words were found. */
export function pickWords(candidates, country, friend, dict) {
  const dropped = [];
  const real = [];
  const seen = new Set();
  for (const item of candidates) {
    const text = String(item).trim();
    const key = text.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    if (isRealEntry(text, dict)) real.push(text);
    else dropped.push(text);
  }
  const content = real.filter((word) => !STOP.has(word.toLowerCase()));
  const functionWords = real.filter((word) => STOP.has(word.toLowerCase()));
  const words = [];
  const push = (text, source) => {
    if (words.length >= 5) return;
    const key = String(text).toLowerCase();
    if (!key || words.some((word) => word.text.toLowerCase() === key)) return;
    words.push({ text: String(text), source });
  };
  for (const word of content) push(word, "list");
  for (const word of functionWords) push(word, "list");
  if (real.length < 5) {
    push(country, "name");
    push(friend, "name");
  }
  return { words, dropped, realCount: real.length };
}

function placeFolder(n, root) {
  const prefix = String(n).padStart(2, "0") + "-";
  const names = fs.readdirSync(root).filter((name) => name.startsWith(prefix));
  if (names.length !== 1) throw new Error("NOT FOUND place folder " + prefix);
  return names[0];
}

function historyFor(rows, section) {
  const lines = [];
  for (const row of rows) {
    const lineId = row[2] || "";
    if (row[1] !== section || !lineId.includes(".hist.")) continue;
    lines.push({ id: lineId, text: row[5] || "" });
  }
  lines.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return lines.map((line) => line.text);
}

function loadReviews() {
  const reviews = [];
  for (let n = 1; n <= 10; n += 1) {
    const id = reviewId(n);
    const file = lessonFile(id);
    if (!file) throw new Error("NOT FOUND " + id);
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    const parts = String(raw.title || "").split(" · ");
    if (parts.length < 3) throw new Error(id + " title NOT FOUND");
    reviews.push({
      id,
      n,
      title: raw.title,
      after: n * 4,
      letters: parts[2].trim(),
      where: parts[1].trim()
    });
  }
  return reviews;
}

export function loadBook() {
  const root = assetsRoot();
  if (!root) throw new Error("NOT FOUND country art");
  const script = scriptFile();
  if (!script) throw new Error("NOT FOUND history script");
  const dict = loadDictionary();
  const freq = loadCommon(fs.readFileSync(path.join(here, "data", "words_common.txt"), "utf8"));
  const rows = parseCsv(fs.readFileSync(script, "utf8"));
  const balloon = path.join(here, "art", "balloon-map.webp");
  if (!fs.existsSync(balloon)) throw new Error("NOT FOUND balloon art");
  const lessons = [];
  const dropped = [];
  for (let n = 1; n <= 40; n += 1) {
    const id = lessonId(n);
    const file = lessonFile(id);
    if (!file) throw new Error("NOT FOUND " + id + " lesson json");
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    if (raw.id !== id) throw new Error(file + " is " + raw.id + ", not " + id);
    const parts = String(raw.title || "").split(" · ");
    if (parts.length < 4) throw new Error(id + " country or friend NOT FOUND");
    const country = parts[1];
    const friend = parts[2];
    const sound = SOUNDS[n - 1];
    if (!sound) throw new Error("NOT FOUND sound for " + id);
    const folder = placeFolder(n, root);
    const friendFile = path.join(root, folder, "friend.webp");
    if (!fs.existsSync(friendFile)) throw new Error("NOT FOUND friend art " + folder);
    const facts = historyFor(rows, folder);
    if (!facts.length) throw new Error("NOT FOUND history for " + folder);
    const historyFile = path.join(here, "art", "history", folder + ".jpg");
    if (!fs.existsSync(historyFile)) throw new Error("NOT FOUND history art " + folder);
    const soundPage = SOUND_PAGES[n - 1];
    if (!soundPage) throw new Error("NOT FOUND sound pictures for " + id);
    const soundWords = [];
    for (const group of soundPage.groups) {
      for (const word of group.words) {
        iconSvg(word);
        soundWords.push({ word, place: group.place });
      }
    }
    if (soundWords.length !== 6) throw new Error(id + " needs six sound pictures");
    const avoid = new Set(soundWords.map((item) => item.word.toLowerCase()));
    const picked = pickDecodable(n, dict, freq, avoid);
    if (picked.words.length !== 5) throw new Error(id + " needs five decodable words");
    lessons.push({
      id,
      n,
      title: raw.title,
      country,
      friend,
      sound,
      soundName: soundPage.name,
      soundLabel: soundLabel(sound, parts[3]),
      forms: formsForSound(sound),
      folder,
      friendSrc: path.relative(here, friendFile).split(path.sep).join("/"),
      historySrc: "art/history/" + folder + ".jpg",
      facts,
      soundGroups: soundPage.groups,
      words: picked.words,
      realCount: picked.realCount,
      file
    });
  }
  return {
    lessons,
    reviews: loadReviews(),
    dropped,
    balloonSrc: "art/balloon-map.webp",
    script,
    assets: root
  };
}

export function checkBook(book) {
  const errors = [];
  if (!book || book.lessons.length !== 40) errors.push("expected 40 countries");
  if (!book.reviews || book.reviews.length !== 10) errors.push("expected 10 reviews on the contents page");
  const countries = new Set();
  book.lessons.forEach((lesson, index) => {
    if (lesson.id !== lessonId(index + 1)) errors.push("order " + lesson.id);
    if (lesson.n !== index + 1) errors.push(lesson.id + " number");
    if (!lesson.country || !lesson.friend) errors.push(lesson.id + " missing place");
    if (countries.has(lesson.country)) errors.push("repeated country " + lesson.country);
    countries.add(lesson.country);
    if (!lesson.forms.length) errors.push(lesson.id + " has no letter");
    if (!lesson.facts.length) errors.push(lesson.id + " has no history");
    for (const fact of lesson.facts) {
      if (!String(fact).trim()) errors.push(lesson.id + " empty history line");
    }
    if (lesson.words.length !== 5) errors.push(lesson.id + " needs five words");
    const nonsense = lesson.words.filter((word) => word.source === "nonsense").length;
    const realShown = lesson.words.filter((word) => word.source === "real").length;
    if (lesson.realCount >= 5 && nonsense > 0) errors.push(lesson.id + " used a made-up word after five real words");
    if (lesson.realCount < 5 && nonsense !== 5 - realShown) errors.push(lesson.id + " made-up words do not fill the five");
    if (realShown !== Math.min(5, lesson.realCount)) errors.push(lesson.id + " real word count");
    for (const word of lesson.words) {
      if (word.source !== "real" && word.source !== "nonsense") errors.push(lesson.id + " bad word source");
      const pattern = word.source === "real" ? isPatternWord(word.text, lesson.n) : taughtFill(word.text, lesson.n);
      if (!pattern) errors.push(lesson.id + " word is not decodable: " + word.text);
    }
    const pictured = [];
    for (const group of lesson.soundGroups || []) {
      for (const word of group.words) pictured.push(String(word).toLowerCase());
    }
    if (pictured.length !== 6) errors.push(lesson.id + " needs six sound pictures");
    const seen = new Set();
    for (const word of pictured.concat(lesson.words.map((word) => word.text.toLowerCase()))) {
      if (!/^[a-z]+$/.test(word)) errors.push(lesson.id + " is not one word: " + word);
      if (seen.has(word)) errors.push(lesson.id + " repeats " + word);
      seen.add(word);
    }
    if (lesson.n === 10) {
      for (const word of lesson.words) {
        if (!word.text.includes("th") || /^(that|this|them|then|than|thus)$/.test(word.text)) {
          errors.push(lesson.id + " th word: " + word.text);
        }
      }
    }
    if (!lesson.historySrc) errors.push(lesson.id + " missing history picture");
    if (lesson.pdfPage !== lesson.n + 2 && lesson.pdfPage != null) errors.push(lesson.id + " page number");
  });
  book.reviews.forEach((review, index) => {
    if (review.after !== (index + 1) * 4) errors.push(review.id + " is not after its four lessons");
    if (!review.letters) errors.push(review.id + " letters NOT FOUND");
  });
  return errors;
}

function esc(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function traceSvg(letters) {
  const size = letters.length > 1 ? 64 : 86;
  return '<svg class="glyph" viewBox="0 0 220 140" aria-hidden="true">'
    + '<text x="110" y="104" text-anchor="middle" font-family="Liberation Serif, Noto Serif, serif" font-weight="700" font-size="'
    + size + '" fill="none" stroke="#111" stroke-width="1.8" stroke-dasharray="1.15 2.5" stroke-linecap="round">'
    + esc(letters) + "</text></svg>";
}

function writeRow(form) {
  const cells = (letters, dotted) => {
    let html = "";
    for (let i = 0; i < 3; i += 1) {
      const trace = i === 0;
      html += '<div class="cell' + (trace ? " trace" : " blank") + '" data-trace="' + esc(letters) + '" data-model="' + (trace ? "dotted" : "blank") + '">'
        + (trace ? traceSvg(dotted) : "")
        + "</div>";
    }
    return html;
  };
  return ""
    + '<div class="pair">'
    + '<p class="case">Capital</p>'
    + '<div class="cells">' + cells(form.capital, form.capital) + "</div>"
    + "</div>"
    + '<div class="pair">'
    + '<p class="case">Small</p>'
    + '<div class="cells">' + cells(form.lower, form.lower) + "</div>"
    + "</div>";
}

function letterChips(forms) {
  return forms.map((form) => esc(form.capital) + " " + esc(form.lower)).join(" · ");
}

function soundLine(lesson) {
  const spelled = lesson.forms.map((form) => form.lower).join("/");
  if (lesson.soundLabel.toLowerCase() === spelled) return "";
  return '<p class="sound">' + esc(lesson.soundLabel) + "</p>";
}

function countryHtml(lesson) {
  const facts = lesson.facts.map((fact) => '<p class="fact">' + esc(fact) + "</p>").join("");
  const words = lesson.words.map((word) => {
    return '<li data-word="' + esc(word.text) + '" data-source="' + word.source + '">' + esc(word.text) + "</li>";
  }).join("");
  const groups = lesson.soundGroups.map((group) => {
    const pics = group.words.map((word) => {
      return '<figure class="pic" data-sound-word="' + esc(word) + '" data-place="' + group.place + '">'
        + iconSvg(word)
        + "<figcaption>" + esc(word) + "</figcaption></figure>";
    }).join("");
    return '<div class="sound-group" data-place="' + group.place + '">'
      + "<h2>" + esc(placeLabel(group.place, lesson.soundName)) + "</h2>"
      + '<div class="pics">' + pics + "</div></div>";
  }).join("");
  const page = lesson.n + 2;
  lesson.pdfPage = page;
  return ""
    + '<article class="sheet country" id="' + lesson.id + '" data-id="' + lesson.id + '" data-country="' + esc(lesson.country) + '" data-friend="' + esc(lesson.friend) + '" data-forms="' + lesson.forms.length + '" data-page="' + page + '" data-folder="' + esc(lesson.folder) + '">'
    + '<header class="top">'
    + '<div class="titles">'
    + '<p class="kicker">Lesson ' + lesson.n + "</p>"
    + "<h1>" + esc(lesson.country) + "</h1>"
    + "</div>"
    + '<div class="letterbox">'
    + '<p class="shown">' + letterChips(lesson.forms) + "</p>"
    + soundLine(lesson)
    + "</div>"
    + "</header>"
    + '<div class="story">'
    + '<div class="who"><img class="friend" src="' + esc(lesson.friendSrc) + '" alt="' + esc(lesson.friend) + '">'
    + '<p class="who-name">' + esc(lesson.friend) + "</p></div>"
    + '<figure class="history"><img src="' + esc(lesson.historySrc) + '" alt=""></figure>'
    + '<div class="facts">' + facts + "</div>"
    + "</div>"
    + '<section class="hand" aria-label="Write the letter">' + lesson.forms.map(writeRow).join("") + "</section>"
    + '<section class="sounds" aria-label="The sound">' + groups + "</section>"
    + '<ul class="words">' + words + "</ul>"
    + '<footer class="foot"><p>Operation Override</p><p>' + page + "</p></footer>"
    + "</article>";
}

function contentsHtml(book) {
  const rows = [];
  for (const lesson of book.lessons) {
    const page = lesson.n + 2;
    rows.push(
      '<div class="toc-row" data-lesson="' + lesson.id + '">'
      + '<span class="pg">' + page + "</span>"
      + '<span class="toc-place">' + esc(lesson.country) + " · " + esc(lesson.friend) + "</span>"
      + '<span class="toc-letters">' + letterChips(lesson.forms) + "</span>"
      + "</div>"
    );
    const review = book.reviews.find((item) => item.after === lesson.n);
    if (review) {
      rows.push(
        '<div class="toc-review" data-review="' + review.id + '">'
        + '<span class="pg"> </span>'
        + "<span>Review " + review.n + " · " + esc(review.letters) + "</span>"
        + "</div>"
      );
    }
  }
  const mid = Math.ceil(rows.length / 2);
  const column = (slice) => '<div class="toc-col">' + slice.join("") + "</div>";
  return ""
    + '<article class="sheet contents" id="contents" data-page="2">'
    + '<header class="toc-head">'
    + '<p class="kicker">Operation Override</p>'
    + "<h1>Contents</h1>"
    + '<p class="toc-note">Forty countries. A review in the game follows every four lessons.</p>'
    + "</header>"
    + '<div class="toc">' + column(rows.slice(0, mid)) + column(rows.slice(mid)) + "</div>"
    + '<footer class="foot"><p>Operation Override</p><p>2</p></footer>'
    + "</article>";
}

function coverHtml(book) {
  const caps = [1, 2, 3, 4].map((n) => '<i class="keycap k' + n + '" aria-hidden="true"></i>').join("");
  return ""
    + '<article class="sheet cover" id="cover" data-page="1">'
    + '<header class="cover-head">'
    + "<h1>Operation Override</h1>"
    + '<p class="subtitle">' + esc(SUBTITLE) + "</p>"
    + "</header>"
    + '<div class="balloon-wrap"><img src="' + esc(book.balloonSrc) + '" alt=""></div>'
    + caps
    + '<p class="name-line">Name:<span class="name-rule"></span></p>'
    + "</article>";
}

const CSS = `
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  background: #d7d0c6;
  color: #241c14;
  font-family: "Noto Sans", "Liberation Sans", sans-serif;
}
.noprint {
  max-width: 210mm;
  margin: 6mm auto;
  padding: 0 4mm;
  font-size: 11pt;
  line-height: 1.45;
  color: #241c14;
}
.noprint a, .noprint button { color: #241c14; font: inherit; }
@page { size: A4; margin: 0; }
.sheet {
  width: 210mm;
  height: 297mm;
  background: #fffaf3;
  color: #241c14;
  position: relative;
  page-break-after: always;
  break-after: page;
  page-break-inside: avoid;
  break-inside: avoid;
  overflow: hidden;
}
.sheet:last-child { page-break-after: auto; break-after: auto; }
.cover {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 11mm 12mm 10mm;
  background: #fff;
  color: #000;
}
.cover-head {
  flex: 0 0 auto;
  width: 100%;
  text-align: center;
  padding-bottom: 2mm;
  border-bottom: 0.8mm solid #000;
}
.cover h1 {
  margin: 0;
  font-family: "Noto Serif Display", "Noto Serif", "Liberation Serif", serif;
  font-weight: 700;
  font-size: 36pt;
  line-height: 1.02;
  letter-spacing: 0.01em;
  color: #000;
  text-align: center;
}
.cover .subtitle {
  margin: 2.2mm 0 0;
  font-family: "Noto Sans", "Liberation Sans", sans-serif;
  font-weight: 700;
  font-size: 13pt;
  line-height: 1.25;
  letter-spacing: 0.02em;
  color: #000;
  text-align: center;
}
.balloon-wrap {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 2mm;
  z-index: 1;
}
.balloon-wrap img {
  height: 100%;
  width: auto;
  max-width: 78%;
  object-fit: contain;
  object-position: center center;
  filter:
    drop-shadow(0.55mm 0 0 #000)
    drop-shadow(-0.55mm 0 0 #000)
    drop-shadow(0 0.55mm 0 #000)
    drop-shadow(0 -0.55mm 0 #000);
}
.cover .keycap {
  position: absolute;
  z-index: 2;
  border-radius: 2.4mm;
  background: linear-gradient(#fffef8, #f0c84a);
  border: 1.15mm solid #000;
  box-shadow: inset 0 -1.7mm 0 #1a1a1a, inset 0 0.7mm 0 #fff;
}
.cover .keycap::after {
  content: "";
  position: absolute;
  left: 12%;
  right: 12%;
  top: 12%;
  height: 22%;
  border-radius: 1.2mm;
  background: #fff;
}
.k1 { left: 14mm; bottom: 58mm; width: 24mm; height: 22mm; transform: rotate(-8deg); }
.k2 { left: 22mm; bottom: 32mm; width: 16mm; height: 15mm; transform: rotate(7deg); }
.k3 { right: 14mm; bottom: 48mm; width: 22mm; height: 20mm; transform: rotate(9deg); }
.k4 { right: 28mm; top: 52mm; width: 15mm; height: 14mm; transform: rotate(-12deg); }
.name-line {
  flex: 0 0 auto;
  z-index: 3;
  display: flex;
  align-items: flex-end;
  gap: 3mm;
  width: 168mm;
  margin: 3mm 0 0;
  padding-top: 1mm;
  font-family: "Noto Sans", "Liberation Sans", sans-serif;
  font-weight: 700;
  font-size: 16pt;
  line-height: 1;
  letter-spacing: 0.04em;
  color: #000;
}
.name-rule {
  flex: 1;
  border-bottom: 0.7mm solid #000;
  height: 0.85em;
}
.contents {
  display: flex;
  flex-direction: column;
  padding: 12mm 12mm 8mm;
  background:
    linear-gradient(#f7e7c8, #f7e7c8) 0 0 / 100% 8mm no-repeat,
    #fffaf3;
}
.toc-head { margin: 4mm 0 4mm; }
.toc-head h1 {
  margin: 0;
  font-family: "Noto Serif Display", "Noto Serif", serif;
  font-size: 28pt;
  line-height: 1.05;
  color: #2a2118;
}
.kicker {
  margin: 0 0 1mm;
  font-size: 9.5pt;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #7a4e16;
  font-weight: 700;
}
.toc-note {
  margin: 1.5mm 0 0;
  font-family: "Noto Serif", serif;
  font-size: 11pt;
  color: #3d3126;
}
.toc {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 8mm;
  align-items: stretch;
}
.toc-col {
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.toc-row, .toc-review {
  display: grid;
  grid-template-columns: 8mm 1fr auto;
  column-gap: 1.6mm;
  align-items: baseline;
  padding: 0.4mm 0;
  border-bottom: 0.2mm solid #eadcc4;
  font-size: 10.5pt;
  line-height: 1.25;
  color: #241c14;
}
.toc-review {
  grid-template-columns: 8mm 1fr;
  color: #6a4a28;
  font-family: "Noto Serif", serif;
  font-style: italic;
  border-bottom-color: transparent;
}
.pg { font-variant-numeric: tabular-nums; font-weight: 700; color: #8a5a16; }
.toc-place { min-width: 0; }
.toc-letters {
  font-family: "Liberation Serif", "Noto Serif", serif;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: #3a2a18;
}
.country {
  display: flex;
  flex-direction: column;
  padding: 7mm 9mm 5mm;
  background:
    linear-gradient(#111, #111) 0 0 / 100% 2.6mm no-repeat,
    #fff;
  color: #111;
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 6mm;
  padding: 2mm 0 1.6mm;
  border-bottom: 0.6mm solid #111;
}
.country .kicker { color: #111; }
.titles { min-width: 0; }
.country h1 {
  margin: 0;
  font-family: "Noto Serif Display", "Noto Serif", "Liberation Serif", serif;
  font-size: 20pt;
  line-height: 1.02;
  font-weight: 700;
  color: #111;
}
.letterbox { text-align: right; flex: 0 0 auto; }
.shown {
  margin: 0;
  font-family: "Liberation Serif", "Noto Serif", serif;
  font-weight: 700;
  font-size: 16pt;
  line-height: 1.05;
  color: #111;
}
.sound {
  margin: 0.3mm 0 0;
  font-size: 9pt;
  font-weight: 700;
  letter-spacing: 0.03em;
  color: #111;
}
.story {
  flex: 0 0 auto;
  display: grid;
  grid-template-columns: 1fr 68mm;
  grid-template-rows: auto auto;
  column-gap: 4mm;
  row-gap: 1.2mm;
  margin-top: 2.2mm;
  align-items: start;
}
.who {
  grid-column: 1;
  grid-row: 1;
  display: flex;
  align-items: center;
  gap: 3mm;
  min-width: 0;
}
.who .friend {
  width: 22mm;
  height: 22mm;
  object-fit: contain;
  object-position: center bottom;
  flex: 0 0 auto;
}
.who-name {
  margin: 0;
  font-family: "Noto Serif", "Liberation Serif", serif;
  font-size: 16pt;
  font-weight: 700;
  line-height: 1.05;
  color: #111;
}
.history {
  grid-column: 2;
  grid-row: 1 / span 2;
  margin: 0;
  height: 46mm;
  border: 0.7mm solid #111;
  overflow: hidden;
  background: #fff;
}
.history img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}
.facts {
  grid-column: 1;
  grid-row: 2;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 1.5mm;
}
.fact {
  margin: 0;
  font-family: "Noto Serif", "Liberation Serif", serif;
  font-size: 10.5pt;
  line-height: 1.25;
  color: #111;
}
.sheet[data-forms="2"] .history { height: 36mm; }
.sheet[data-forms="2"] .fact { font-size: 9.5pt; }
.hand {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.4mm;
  margin-top: 2.2mm;
}
.pair {
  height: 28mm;
  display: grid;
  grid-template-columns: 18mm 1fr;
  column-gap: 2mm;
  align-items: stretch;
}
.sheet[data-forms="2"] .pair { height: 16mm; }
.case {
  margin: 0;
  align-self: center;
  font-size: 8pt;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-weight: 700;
  color: #111;
}
.cells {
  height: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 2.2mm;
  min-height: 0;
}
.cell {
  position: relative;
  min-height: 0;
  border-radius: 1.6mm;
  background-color: #fffdf8;
  background-image:
    linear-gradient(#2c241c, #2c241c),
    repeating-linear-gradient(90deg, #c4534a 0 1.2mm, transparent 1.2mm 2.3mm),
    linear-gradient(#2c241c, #2c241c),
    linear-gradient(#8d7458, #8d7458);
  background-size: 100% 0.32mm, 100% 0.32mm, 100% 0.48mm, 100% 0.32mm;
  background-position: 0 10%, 0 42%, 0 74%, 0 94%;
  background-repeat: no-repeat;
  box-shadow: inset 0 0 0 0.28mm #e6d5b6;
  overflow: hidden;
}
.glyph {
  position: absolute;
  left: 50%;
  bottom: 4%;
  height: 92%;
  width: auto;
  transform: translateX(-50%);
}
.sounds {
  flex: 0 0 auto;
  display: flex;
  gap: 4mm;
  margin-top: 2mm;
}
.sound-group { flex: 1; min-width: 0; }
.sound-group h2 {
  margin: 0 0 1mm;
  font-family: "Noto Sans", "Liberation Sans", sans-serif;
  font-size: 8.5pt;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: #111;
}
.pics {
  display: flex;
  gap: 1.4mm;
}
.pic {
  flex: 1;
  min-width: 0;
  margin: 0;
  text-align: center;
}
.pic .ico {
  width: 18mm;
  height: 16mm;
  display: block;
  margin: 0 auto;
}
.sound-group[data-place="middle"]:only-child .pic .ico { width: 20mm; height: 18mm; }
.pic figcaption {
  margin-top: 0.4mm;
  font-family: "Noto Sans", "Liberation Sans", sans-serif;
  font-size: 8.5pt;
  font-weight: 700;
  line-height: 1.1;
  color: #111;
}
.words {
  list-style: none;
  margin: 1.8mm 0 0;
  padding: 1.4mm 0 0;
  border-top: 0.45mm solid #111;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1mm 7mm;
  flex: 0 0 auto;
}
.words li {
  font-family: "Noto Serif", "Liberation Serif", serif;
  font-size: 13pt;
  font-weight: 700;
  line-height: 1.15;
  color: #111;
}
.words li::before {
  content: "";
  display: inline-block;
  width: 1.6mm;
  height: 1.6mm;
  margin-right: 1.6mm;
  border-radius: 50%;
  background: #111;
  vertical-align: 0.12em;
}
.foot {
  flex: 0 0 auto;
  display: flex;
  justify-content: space-between;
  margin-top: auto;
  padding-top: 1.2mm;
  border-top: 0.35mm solid #111;
  font-size: 8.5pt;
  color: #111;
}
.foot p { margin: 0; }
@media screen {
  .sheet { margin: 0 auto 8mm; box-shadow: 0 1px 8px rgba(0, 0, 0, 0.28); }
}
@media print {
  body { background: #fff; }
  .noprint { display: none !important; }
  .sheet { margin: 0; box-shadow: none; }
  .cover, .country, .contents, .cell, .cover .keycap, .history {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}
`;

export function renderHtml(book) {
  for (const lesson of book.lessons) lesson.pdfPage = lesson.n + 2;
  const jumps = book.lessons.map((lesson) => '<a href="#' + lesson.id + '">' + lesson.id + "</a>").join(" ");
  return "<!DOCTYPE html>\n"
    + '<html lang="en">\n<head>\n'
    + '<meta charset="utf-8">\n'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
    + "<title>Operation Override</title>\n"
    + "<style>\n" + CSS + "</style>\n</head>\n<body>\n"
    + '<div class="noprint">\n'
    + "<p><strong>Operation Override.</strong> "
    + esc(SUBTITLE) + ". "
    + 'Print these pages, or open <a href="operation-override-booklet.pdf">operation-override-booklet.pdf</a>.</p>\n'
    + '<p><button type="button" onclick="window.print()">Print</button></p>\n'
    + '<p class="jumps">' + jumps + "</p>\n"
    + "</div>\n"
    + coverHtml(book) + "\n"
    + contentsHtml(book) + "\n"
    + book.lessons.map(countryHtml).join("\n") + "\n"
    + "</body>\n</html>\n";
}
