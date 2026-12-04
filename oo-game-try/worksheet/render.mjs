/* Operation Override booklet.
   Cover, contents, one A4 page for each of the 40 countries,
   and a review page after every four lessons.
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
export const WRITE_SQUARES = 10;
export const BOOKLET_PAGES = 52;
const KEYCAP_LETTERS = ["F", "A", "T", "C"];

export function lessonPdfPage(n) {
  return n + 2 + Math.floor((n - 1) / 4);
}

export function reviewPdfPage(n) {
  return lessonPdfPage(n * 4) + 1;
}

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
  const drone = path.join(here, "art", "drone.webp");
  if (!fs.existsSync(drone)) throw new Error("NOT FOUND drone art");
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
  const book = {
    lessons,
    reviews: loadReviews(),
    dropped,
    balloonSrc: "art/balloon-map.webp",
    droneSrc: "art/drone.webp",
    script,
    assets: root
  };
  for (const lesson of book.lessons) lesson.pdfPage = lessonPdfPage(lesson.n);
  for (const review of book.reviews) review.pdfPage = reviewPdfPage(review.n);
  return book;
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
    if (lesson.pdfPage !== lessonPdfPage(lesson.n)) errors.push(lesson.id + " page number");
  });
  book.reviews.forEach((review, index) => {
    if (review.after !== (index + 1) * 4) errors.push(review.id + " is not after its four lessons");
    if (!review.letters) errors.push(review.id + " letters NOT FOUND");
    if (review.pdfPage !== reviewPdfPage(review.n)) errors.push(review.id + " page number");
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
  const size = letters.length > 1 ? 62 : 92;
  const y = letters.length > 1 ? 84 : 96;
  return '<svg class="glyph" viewBox="0 0 120 120" aria-hidden="true">'
    + '<text x="60" y="' + y + '" text-anchor="middle" font-family="Liberation Serif, Noto Serif, serif" font-weight="700" font-size="'
    + size + '" fill="none" stroke="#111" stroke-width="2.6" stroke-dasharray="2.4 3.6" stroke-linecap="round">'
    + esc(letters) + "</text></svg>";
}

function squareRow(letters) {
  let html = "";
  for (let i = 0; i < WRITE_SQUARES; i += 1) {
    const model = i === 0;
    html += '<div class="sq' + (model ? " model" : "") + '" data-trace="' + esc(letters) + '" data-model="' + (model ? "dotted" : "blank") + '">'
      + (model ? traceSvg(letters) : "")
      + "</div>";
  }
  return '<div class="sqrow">' + html + "</div>";
}

function writeRow(form) {
  return ""
    + '<div class="pair" data-form="' + esc(form.lower) + '">'
    + '<p class="case">Capital</p>'
    + squareRow(form.capital)
    + '<p class="case">Small</p>'
    + squareRow(form.lower)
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

function wordsHtml(lesson) {
  return lesson.words.map((word) => {
    return '<li data-word="' + esc(word.text) + '" data-source="' + word.source + '">' + esc(word.text) + "</li>";
  }).join("");
}

function soundGroupsHtml(lesson) {
  return lesson.soundGroups.map((group) => {
    const pics = group.words.map((word) => {
      return '<figure class="pic" data-sound-word="' + esc(word) + '" data-place="' + group.place + '">'
        + iconSvg(word)
        + "<figcaption>" + esc(word) + "</figcaption></figure>";
    }).join("");
    return '<div class="sound-group" data-place="' + group.place + '">'
      + "<h2>" + esc(placeLabel(group.place, lesson.soundName)) + "</h2>"
      + '<div class="pics">' + pics + "</div></div>";
  }).join("");
}

function countryHtml(lesson) {
  const facts = lesson.facts.map((fact) => {
    return '<div class="fact-block"><p class="fact">' + esc(fact) + "</p>"
      + '<div class="translate" aria-label="Write this in your language"></div></div>';
  }).join("");
  const page = lesson.pdfPage;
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
    + '<section class="sounds" aria-label="The sound">' + soundGroupsHtml(lesson) + "</section>"
    + '<ul class="words">' + wordsHtml(lesson) + "</ul>"
    + '<footer class="foot"><p>Operation Override</p><p>' + page + "</p></footer>"
    + "</article>";
}

function reviewHtml(review, book) {
  const lessons = book.lessons.filter((lesson) => lesson.n > review.after - 4 && lesson.n <= review.after);
  const blocks = lessons.map((lesson) => {
    return '<section class="rev-letter" data-lesson="' + lesson.id + '">'
      + '<h2 class="rev-letter-name">' + letterChips(lesson.forms) + "</h2>"
      + '<div class="hand">' + lesson.forms.map(writeRow).join("") + "</div>"
      + '<div class="sounds">' + soundGroupsHtml(lesson) + "</div>"
      + '<ul class="words">' + wordsHtml(lesson) + "</ul>"
      + "</section>";
  }).join("");
  const page = review.pdfPage;
  return ""
    + '<article class="sheet review" id="' + review.id + '" data-review="' + review.id + '" data-page="' + page + '" data-letters="' + esc(review.letters) + '">'
    + '<header class="top">'
    + '<div class="titles">'
    + '<p class="kicker">Review ' + review.n + "</p>"
    + "<h1>" + esc(review.letters) + "</h1>"
    + "</div>"
    + "</header>"
    + '<div class="rev-letters">' + blocks + "</div>"
    + '<footer class="foot"><p>Operation Override</p><p>' + page + "</p></footer>"
    + "</article>";
}

function contentsHtml(book) {
  const rows = [];
  for (const lesson of book.lessons) {
    rows.push(
      '<div class="toc-row" data-lesson="' + lesson.id + '">'
      + '<span class="pg">' + lesson.pdfPage + "</span>"
      + '<span class="toc-place">' + esc(lesson.country) + " · " + esc(lesson.friend) + "</span>"
      + '<span class="toc-letters">' + letterChips(lesson.forms) + "</span>"
      + "</div>"
    );
    const review = book.reviews.find((item) => item.after === lesson.n);
    if (review) {
      rows.push(
        '<div class="toc-review" data-review="' + review.id + '">'
        + '<span class="pg">' + review.pdfPage + "</span>"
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
    + '<p class="toc-note">Forty countries. A review page follows every four lessons.</p>'
    + "</header>"
    + '<div class="toc">' + column(rows.slice(0, mid)) + column(rows.slice(mid)) + "</div>"
    + '<footer class="foot"><p>Operation Override</p><p>2</p></footer>'
    + "</article>";
}

function coverHtml(book) {
  const caps = KEYCAP_LETTERS.map((letter, index) => {
    return '<i class="keycap k' + (index + 1) + '" data-letter="' + letter + '">' + letter + "</i>";
  }).join("");
  return ""
    + '<article class="sheet cover" id="cover" data-page="1">'
    + '<header class="cover-head">'
    + "<h1>Operation Override</h1>"
    + '<p class="subtitle">' + esc(SUBTITLE) + "</p>"
    + "</header>"
    + '<div class="balloon-wrap"><img src="' + esc(book.balloonSrc) + '" alt=""></div>'
    + '<img class="drone" src="' + esc(book.droneSrc) + '" alt="">'
    + caps
    + '<p class="name-line">Name:<span class="name-rule"></span></p>'
    + "</article>";
}

/* Fonts are bundled in fonts/ so the booklet looks the same on any computer. */
const FONT_FACES = `
@font-face { font-family: "Noto Sans"; font-style: normal; font-weight: 100 900; font-stretch: 62.5% 100%; src: url("fonts/NotoSans-VariableFont-wdth-wght.ttf"); }
@font-face { font-family: "Noto Sans"; font-style: italic; font-weight: 100 900; font-stretch: 62.5% 100%; src: url("fonts/NotoSans-Italic-VariableFont-wdth-wght.ttf"); }
@font-face { font-family: "Noto Serif"; font-style: normal; font-weight: 100 900; font-stretch: 62.5% 100%; src: url("fonts/NotoSerif-VariableFont-wdth-wght.ttf"); }
@font-face { font-family: "Noto Serif"; font-style: italic; font-weight: 100 900; font-stretch: 62.5% 100%; src: url("fonts/NotoSerif-Italic-VariableFont-wdth-wght.ttf"); }
@font-face { font-family: "Noto Serif Display"; font-style: normal; font-weight: 100 900; font-stretch: 62.5% 100%; src: url("fonts/NotoSerifDisplay-VariableFont-wdth-wght.ttf"); }
@font-face { font-family: "Noto Serif Display"; font-style: italic; font-weight: 100 900; font-stretch: 62.5% 100%; src: url("fonts/NotoSerifDisplay-Italic-VariableFont-wdth-wght.ttf"); }
@font-face { font-family: "Liberation Serif"; font-style: normal; font-weight: 400; src: url("fonts/LiberationSerif-Regular.ttf"); }
@font-face { font-family: "Liberation Serif"; font-style: normal; font-weight: 700; src: url("fonts/LiberationSerif-Bold.ttf"); }
@font-face { font-family: "Liberation Serif"; font-style: italic; font-weight: 400; src: url("fonts/LiberationSerif-Italic.ttf"); }
@font-face { font-family: "Liberation Serif"; font-style: italic; font-weight: 700; src: url("fonts/LiberationSerif-BoldItalic.ttf"); }
@font-face { font-family: "Liberation Sans"; font-style: normal; font-weight: 400; src: url("fonts/LiberationSans-Regular.ttf"); }
@font-face { font-family: "Liberation Sans"; font-style: normal; font-weight: 700; src: url("fonts/LiberationSans-Bold.ttf"); }
@font-face { font-family: "Liberation Sans"; font-style: italic; font-weight: 400; src: url("fonts/LiberationSans-Italic.ttf"); }
@font-face { font-family: "Liberation Sans"; font-style: italic; font-weight: 700; src: url("fonts/LiberationSans-BoldItalic.ttf"); }
`;

const CSS = FONT_FACES + `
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
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 2.4mm;
  background: linear-gradient(#fffef8, #f0c84a);
  border: 1.15mm solid #000;
  box-shadow: inset 0 -1.7mm 0 #1a1a1a, inset 0 0.7mm 0 #fff;
  font-family: "Liberation Serif", "Noto Serif", serif;
  font-weight: 700;
  color: #1a1208;
  line-height: 1;
}
.drone {
  position: absolute;
  z-index: 3;
  width: 48mm;
  height: auto;
  right: 8mm;
  top: 72mm;
  filter:
    drop-shadow(0.5mm 0 0 #000)
    drop-shadow(-0.5mm 0 0 #000)
    drop-shadow(0 0.5mm 0 #000)
    drop-shadow(0 -0.5mm 0 #000);
}
.k1 { left: 12mm; bottom: 62mm; width: 24mm; height: 22mm; transform: rotate(-8deg); font-size: 20pt; }
.k2 { left: 18mm; bottom: 34mm; width: 17mm; height: 16mm; transform: rotate(7deg); font-size: 14pt; }
.k3 { right: 12mm; bottom: 42mm; width: 22mm; height: 20mm; transform: rotate(9deg); font-size: 18pt; }
.k4 { left: 16mm; top: 48mm; width: 16mm; height: 15mm; transform: rotate(-12deg); font-size: 13pt; }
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
  grid-template-columns: 9mm 1fr auto;
  column-gap: 1.4mm;
  align-items: baseline;
  padding: 0.15mm 0;
  border-bottom: 0.2mm solid #eadcc4;
  font-size: 9.4pt;
  line-height: 1.2;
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
.country, .review {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 8mm 9mm 6mm;
  background:
    linear-gradient(#b4532a, #b4532a) 0 0 / 100% 3mm no-repeat,
    #fffaf3;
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
.country h1, .review h1 {
  margin: 0;
  font-family: "Noto Serif Display", "Noto Serif", "Liberation Serif", serif;
  font-size: 22pt;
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
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: 1fr 84mm;
  grid-template-rows: auto 1fr;
  column-gap: 5mm;
  row-gap: 2.4mm;
  margin-top: 2mm;
  min-height: 0;
  align-items: stretch;
}
.who {
  grid-column: 1;
  grid-row: 1;
  display: flex;
  align-items: center;
  gap: 4mm;
  min-width: 0;
}
.who .friend {
  width: 36mm;
  height: 36mm;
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
  height: auto;
  min-height: 78mm;
  border: 0.8mm solid #111;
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
  justify-content: space-between;
  gap: 1.6mm;
}
.fact-block { min-width: 0; }
.fact {
  margin: 0;
  font-family: "Noto Serif", "Liberation Serif", serif;
  font-size: 11.5pt;
  line-height: 1.28;
  color: #111;
}
.translate {
  height: 7.2mm;
  margin: 0.7mm 0 0;
  border-bottom: 0.45mm solid #111;
}
.sheet[data-forms="2"] .who .friend { width: 28mm; height: 28mm; }
.sheet[data-forms="2"] .history { min-height: 62mm; }
.sheet[data-forms="2"] .fact { font-size: 10pt; }
.sheet[data-forms="2"] .translate { height: 5.6mm; }
.hand {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: 2.2mm;
  margin-top: 2mm;
}
.pair {
  display: grid;
  grid-template-columns: 20mm 1fr;
  column-gap: 2mm;
  row-gap: 1.5mm;
  align-items: center;
}
.case {
  margin: 0;
  align-self: center;
  font-size: 8pt;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-weight: 700;
  color: #111;
}
.sqrow {
  display: grid;
  grid-template-columns: repeat(10, 15.4mm);
  gap: 1.15mm;
  justify-content: start;
}
.sq {
  position: relative;
  width: 15.4mm;
  height: 15.4mm;
  border: 0.45mm solid #111;
  border-radius: 0.7mm;
  background: #fff;
  overflow: hidden;
}
.sheet[data-forms="2"] .sqrow { grid-template-columns: repeat(10, 12.2mm); gap: 0.85mm; }
.sheet[data-forms="2"] .sq { width: 12.2mm; height: 12.2mm; }
.sheet[data-forms="2"] .pair { row-gap: 1mm; }
.glyph {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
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
  width: 34mm;
  height: 32mm;
  display: block;
  margin: 0 auto;
}
.sound-group[data-place="middle"]:only-child .pic .ico { width: 36mm; height: 34mm; }
.sheet[data-forms="2"] .pic .ico { width: 26mm; height: 24mm; }
.pic figcaption {
  margin-top: 0.8mm;
  font-family: "Noto Sans", "Liberation Sans", sans-serif;
  font-size: 10pt;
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
  font-size: 15pt;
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
  margin-top: 1.5mm;
  padding-top: 1.2mm;
  border-top: 0.35mm solid #111;
  font-size: 8.5pt;
  color: #111;
}
.review { padding: 6.5mm 7mm 5mm; }
.review h1 { font-size: 16pt; }
.review .top { padding: 1.2mm 0 1mm; }
.rev-letters {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 2mm;
  margin-top: 1.2mm;
}
.rev-letter {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1.3mm;
  border-top: 0.4mm solid #111;
  padding-top: 1.1mm;
}
.review .hand,
.review .sounds,
.review .words,
.rev-letter-name { flex: 0 0 auto; }
.rev-letter-name {
  margin: 0;
  font-family: "Liberation Serif", "Noto Serif", serif;
  font-size: 12pt;
  font-weight: 700;
  line-height: 1;
  color: #111;
}
.review .hand { gap: 0.7mm; margin-top: 0; }
.review .pair { grid-template-columns: 16mm 1fr; row-gap: 0.55mm; column-gap: 1.2mm; }
.review .case { font-size: 6.5pt; }
.review .sqrow { grid-template-columns: repeat(10, 8.6mm); gap: 0.6mm; }
.review .sq { width: 8.6mm; height: 8.6mm; border-width: 0.35mm; }
.review .sounds { gap: 3mm; margin-top: 0.6mm; }
.review .sound-group h2 { font-size: 7.5pt; margin-bottom: 0.5mm; }
.review .pic .ico,
.review .sound-group[data-place="middle"]:only-child .pic .ico { width: 16mm; height: 14.5mm; }
.review .pic figcaption { margin-top: 0.4mm; font-size: 7.4pt; }
.review .words {
  margin: 1.2mm 0 0;
  padding: 0.8mm 0 0;
  gap: 0.3mm 4mm;
  border-top-width: 0.35mm;
}
.review .words li { font-size: 11pt; }
.review .words li::before { width: 1.2mm; height: 1.2mm; margin-right: 1.1mm; }
body.gray { background: #fff; color: #000; }
body.gray .sheet,
body.gray .cover,
body.gray .contents,
body.gray .country,
body.gray .review {
  background: #fff;
  color: #000;
}
body.gray .country,
body.gray .review {
  background:
    linear-gradient(#000, #000) 0 0 / 100% 3mm no-repeat,
    #fff;
}
body.gray .kicker,
body.gray .pg,
body.gray .toc-review,
body.gray .toc-note,
body.gray .toc-head h1,
body.gray .toc-letters { color: #000; }
body.gray .toc-row,
body.gray .toc-review { border-bottom-color: #000; }
body.gray .cover .keycap {
  background: #fff;
  color: #000;
  box-shadow: inset 0 -1.5mm 0 #000;
}
body.gray img {
  filter: grayscale(1) contrast(1.2);
}
body.gray .balloon-wrap img,
body.gray .drone {
  filter:
    grayscale(1) contrast(1.25)
    drop-shadow(0.55mm 0 0 #000)
    drop-shadow(-0.55mm 0 0 #000)
    drop-shadow(0 0.55mm 0 #000)
    drop-shadow(0 -0.55mm 0 #000);
}
.foot p { margin: 0; }
@media screen {
  .sheet { margin: 0 auto 8mm; box-shadow: 0 1px 8px rgba(0, 0, 0, 0.28); }
}
@media print {
  body { background: #fff; }
  .noprint { display: none !important; }
  .sheet { margin: 0; box-shadow: none; }
  .cover, .country, .review, .contents, .sq, .cover .keycap, .history {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}
`;

export function renderHtml(book, options) {
  const gray = Boolean(options && options.gray);
  const jumps = book.lessons.map((lesson) => '<a href="#' + lesson.id + '">' + lesson.id + "</a>").join(" ");
  const reviewJumps = book.reviews.map((review) => '<a href="#' + review.id + '">' + review.id + "</a>").join(" ");
  const sheets = [];
  for (const lesson of book.lessons) {
    sheets.push(countryHtml(lesson));
    const review = book.reviews.find((item) => item.after === lesson.n);
    if (review) sheets.push(reviewHtml(review, book));
  }
  return "<!DOCTYPE html>\n"
    + '<html lang="en">\n<head>\n'
    + '<meta charset="utf-8">\n'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
    + "<title>Operation Override</title>\n"
    + "<style>\n" + CSS + "</style>\n</head>\n"
    + "<body" + (gray ? ' class="gray"' : "") + ">\n"
    + '<div class="noprint">\n'
    + "<p><strong>Operation Override.</strong> "
    + esc(SUBTITLE) + ". "
    + 'Print these pages, or open <a href="operation-override-booklet.pdf">operation-override-booklet.pdf</a> '
    + "(the color booklet). The black and white booklet is "
    + '<a href="operation-override-booklet-grayscale.pdf">operation-override-booklet-grayscale.pdf</a>.</p>\n'
    + '<p><button type="button" onclick="window.print()">Print</button></p>\n'
    + '<p class="jumps">' + jumps + " " + reviewJumps + "</p>\n"
    + "</div>\n"
    + coverHtml(book) + "\n"
    + contentsHtml(book) + "\n"
    + sheets.join("\n") + "\n"
    + "</body>\n</html>\n";
}
