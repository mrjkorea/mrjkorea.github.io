/* Rule tests for the 50 oo-game-try lesson files. Node built-ins only.
   Run: node oo-game-try/lessons/data-tests/rules.test.mjs */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { soundForStage, soundMatches } from "./places.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, "../data");
const repo = path.resolve(here, "../../..");
const lessonsTry = path.join(repo, "oo-lessons-try");

const ORDER = [];
for (let block = 0; block < 10; block += 1) {
  for (let n = 1; n <= 4; n += 1) ORDER.push("L" + String(block * 4 + n).padStart(2, "0"));
  ORDER.push("R" + String(block + 1).padStart(2, "0"));
}
const FOLLOW = { R01: "L04", R02: "L08", R03: "L12", R04: "L16", R05: "L20", R06: "L24", R07: "L28", R08: "L32", R09: "L36", R10: "L40" };
const NEW_LETTER = {
  L01: "f", L02: "a", L03: "t", L04: "c", L05: "j", L06: "h", L07: "i", L08: "s", L09: "k",
  L11: "d", L12: "n", L13: "r", L14: "e", L20: "o", L22: "l", L23: "p", L24: "u", L25: "g",
  L27: "m", L28: "b", L29: "w", L31: "v", L32: "q", L33: "y", L34: "z", L40: "x"
};
const MADE_UP = new Set(["fa", "af", "ta", "ot", "ae", "ie", "oe", "ue"]);
const L20_MD5 = "795f7756ebd00672623cd597b84ac5eb";
const PLACES = new Set(["begin", "middle", "end"]);

const errors = [];
function check(ok, message) {
  if (!ok) errors.push(message);
}

function lessonNumber(id) {
  return Number(id.slice(1));
}
function allowsPeriod(id) {
  return id.startsWith("L") ? lessonNumber(id) >= 13 : lessonNumber(id) >= 4;
}
function allowsShift(id) {
  return id.startsWith("L") ? lessonNumber(id) >= 37 : id === "R10";
}

function compileToken(raw, lesson) {
  if (raw && typeof raw === "object") return raw;
  const text = String(raw);
  if (text === " " || text === "space") return { t: "space" };
  const words = lesson.words || {};
  const letters = lesson.letters || {};
  const isolated = lesson.isolated || "";
  if (words[text]) return { t: "word", w: text, digraphs: words[text].digraphs || [] };
  if (letters[text]) return { t: "letter", ch: text, id: letters[text].id, text: letters[text].text };
  if (text.length >= 1 && isolated.indexOf(text.charAt(0)) !== -1 && [...text].every((ch) => ch === text.charAt(0))) {
    if (text.length === 1) return { t: "sound", key: text };
    return { t: "os", n: text.length, key: text.charAt(0) };
  }
  if (text.length === 1 || text === "Shift" || text === "Enter") return { t: "key", key: text };
  throw new Error("Unknown item \"" + text + "\"");
}

function flatten(line) {
  const steps = [];
  for (const tok of line) {
    if (tok.t === "space") steps.push(" ");
    else if (tok.t === "sound") steps.push(tok.key);
    else if (tok.t === "os") for (let i = 0; i < tok.n; i += 1) steps.push(tok.key);
    else if (tok.t === "letter") steps.push(tok.ch);
    else if (tok.t === "word") for (const ch of tok.w) steps.push(ch);
    else if (tok.t === "key") steps.push(tok.key);
    else throw new Error("Bad token " + JSON.stringify(tok));
  }
  return steps;
}

function pictureList(lesson, stage) {
  if (Array.isArray(stage.pictures)) return stage.pictures;
  if (typeof stage.pictures === "string" && lesson.pictures) return lesson.pictures[stage.pictures] || null;
  return null;
}

function realWord(word, dict) {
  const text = String(word).toLowerCase();
  if (dict.has(text)) return true;
  const parts = text.split(/\s+/).filter(Boolean);
  return parts.length > 1 && parts.every((part) => dict.has(part));
}

const dict = new Set(
  zlib.gunzipSync(fs.readFileSync(path.join(lessonsTry, "test/words-2-15.txt.gz")))
    .toString("utf8")
    .split("\n")
    .map((word) => word.trim().toLowerCase())
    .filter(Boolean)
);

const l20Copy = fs.readFileSync(path.join(dataDir, "L20.json"));
const l20Source = fs.readFileSync(path.join(lessonsTry, "data/L20.json"));
check(l20Copy.equals(l20Source), "L20.json is not byte-identical to oo-lessons-try/data/L20.json");
check(crypto.createHash("md5").update(l20Copy).digest("hex") === L20_MD5, "L20.json md5 is not the approved Oslo file");
for (const name of ["SAMPLE.json", "schema.json"]) {
  const copy = fs.readFileSync(path.join(dataDir, name));
  const source = fs.readFileSync(path.join(lessonsTry, "data", name));
  check(copy.equals(source), name + " is not a byte copy of oo-lessons-try/data/" + name);
}

const loaded = {};
for (const id of ORDER) {
  const file = path.join(dataDir, id + ".json");
  check(fs.existsSync(file), "missing " + id + ".json");
  if (!fs.existsSync(file)) continue;
  loaded[id] = JSON.parse(fs.readFileSync(file, "utf8"));
  check(loaded[id].id === id, id + " file id is " + loaded[id].id);
}

const taught = new Set();
const taughtSounds = new Set(["Enter"]);
let practiceLines = 0;
let pictureSlots = 0;

for (const id of ORDER) {
  const lesson = loaded[id];
  if (!lesson) continue;
  if (NEW_LETTER[id]) taught.add(NEW_LETTER[id]);
  if (id.startsWith("L") && lesson.answerKey) {
    taughtSounds.add(lesson.answerKey);
    if (lesson.answerKey === "ou") taughtSounds.add("ow");
  }
  const taughtNow = new Set(taught);

  check(Array.isArray(lesson.stages) && lesson.stages.length === 5, id + " needs 5 stages");
  if (!Array.isArray(lesson.stages) || lesson.stages.length !== 5) continue;
  const stages = lesson.stages;
  check(stages[0].id === "meet" && stages[0].kind === "type" && stages[0].pushback === true, id + " stage 1 is Meet the key with pushback");
  check(stages[1].id === "practice" && stages[1].kind === "type" && stages[1].pushback === false, id + " stage 2 is Practice with no pushback");
  check(stages[2].kind === "picture" && stages[3].kind === "picture", id + " stages 3 and 4 are the two picture stages");
  check(stages[4].id === "challenge" && stages[4].kind === "type" && stages[4].pushback === false && stages[4].hidden === true, id + " stage 5 is Challenge, hidden, no pushback");

  const pictureStages = stages.filter((stage) => stage.kind === "picture");
  check(pictureStages.length === 2, id + " has " + pictureStages.length + " picture stages");
  const asks = pictureStages.map((stage) => stage.ask);
  check(asks.every((ask) => PLACES.has(ask)), id + " picture places are " + asks.join(","));

  if (id.startsWith("R")) {
    check(lesson.kind === "review", id + " kind");
    check(lesson.father === null, id + " introduces a father line");
    const followed = loaded[FOLLOW[id]];
    check(!!followed, id + " has no followed lesson");
    if (followed) {
      for (const ch of lesson.allowedLetters || "") {
        check(followed.allowedLetters.includes(ch), id + " new letter " + ch);
      }
    }
  } else {
    check(lesson.kind === "lesson", id + " kind");
    check(lesson.father && typeof lesson.father.text === "string" && lesson.father.text.length > 0 && !lesson.father.text.includes("\n"), id + " father line");
    const letters = (lesson.allowedLetters || "").split("");
    check(letters.length === taughtNow.size && letters.every((ch) => taughtNow.has(ch)), id + " allowedLetters " + lesson.allowedLetters + " vs taught " + [...taughtNow].sort().join(""));
  }

  check(!lesson.words || !Object.prototype.hasOwnProperty.call(lesson.words, "a"), id + " words map has standalone a");

  for (const stage of stages) {
    if (stage.kind === "picture") {
      const list = pictureList(lesson, stage);
      check(Array.isArray(list) && list.length > 0, id + " " + stage.id + " picture list");
      if (!Array.isArray(list)) continue;
      const answers = list.map((picture) => picture.answer);
      check(answers.some((answer) => answer === "Enter"), id + " " + stage.name + " has no Enter");
      check(!answers.every((answer) => answer === "Enter"), id + " " + stage.name + " is all Enter");
      const sound = soundForStage(id, { ...stage, pictures: list });
      for (const picture of list) {
        pictureSlots += 1;
        check(picture.answer !== picture.word, id + " " + stage.id + " types the picture word " + picture.word);
        check(picture.answer === "Enter" || taughtSounds.has(picture.answer), id + " " + stage.id + " answer " + picture.answer + " is not taught yet");
        if (id.startsWith("L")) {
          const own = lesson.answerKey === "ou" ? picture.answer === "ou" || picture.answer === "ow" : picture.answer === lesson.answerKey;
          check(picture.answer === "Enter" || own, id + " " + stage.id + " answer " + picture.answer + " is not this lesson's sound");
        }
        const honest = soundMatches(picture.word, sound, stage.ask, picture.answer);
        const placeLabel = stage.ask === "end" ? "ending in" : stage.ask === "begin" ? "beginning with" : "holding";
        check(honest, id + " " + stage.name + " marks " + picture.word + " as " + placeLabel + " " + picture.answer + " and that place is wrong");
        check(picture.word !== "a", id + " picture word is standalone a");
        check(!MADE_UP.has(String(picture.word).toLowerCase()), id + " picture made-up bit " + picture.word);
        check(realWord(picture.word, dict), id + " picture word is not a real word: " + picture.word);
        const file = path.resolve(lessonsTry, picture.file || "");
        check(picture.file && fs.existsSync(file), id + " missing picture file " + picture.file);
        const harperHere = path.join(lessonsTry, "harper", picture.word + ".mp3");
        const harperOslo = path.join(repo, "oslo-try/harper", picture.word + ".mp3");
        check(fs.existsSync(harperHere) || fs.existsSync(harperOslo), "AUDIO-NEEDED " + picture.word + " (" + id + ")");
      }
      continue;
    }

    check(Array.isArray(stage.lines) && stage.lines.length > 0, id + " " + stage.id + " has no lines");
    if (!Array.isArray(stage.lines)) continue;
    stage.lines.forEach((line, index) => {
      let tokens;
      try {
        tokens = line.map((token) => compileToken(token, lesson));
      } catch (error) {
        check(false, id + " " + stage.id + " line " + (index + 1) + " " + error.message);
        return;
      }
      const steps = flatten(tokens);
      if (stage.id === "practice" && (lesson.allowedLetters.length >= 10 || id === "L10")) {
        practiceLines += 1;
        check(steps.length >= 24 && steps.length <= 36, id + " practice line " + (index + 1) + " has " + steps.length + " keys");
      }
      let prev = "";
      for (const step of steps) {
        if (step === " ") {
          prev = step;
          continue;
        }
        if (step === ".") check(allowsPeriod(id), id + " types a period before L13");
        else if (step === "Shift" || step === "?") check(allowsShift(id), id + " types " + step + " before L37");
        else if (step === "Enter") check(false, id + " " + stage.id + " types Enter on a typing line");
        else {
          check(/^[a-z]$/.test(step), id + " " + stage.id + " types " + JSON.stringify(step));
          const allowed = id.startsWith("R") ? loaded[FOLLOW[id]].allowedLetters : lesson.allowedLetters;
          check(allowed.includes(step) && taughtNow.has(step), id + " types " + step + " before it is taught");
        }
        if (step === "?") check(prev === "Shift", id + " question mark does not follow Shift");
        prev = step;
      }
      for (const tok of tokens) {
        if (tok.t !== "word") continue;
        check(tok.w !== "a", id + " standalone a");
        check(!MADE_UP.has(tok.w), id + " two-letter made-up bit " + tok.w);
        if (tok.loneDigraph) {
          for (const ch of tok.w) check(taughtNow.has(ch), id + " lone sound " + tok.w + " uses " + ch + " too soon");
          continue;
        }
        check(tok.w.length !== 2 || !MADE_UP.has(tok.w), id + " two-letter made-up bit " + tok.w);
        check(dict.has(tok.w.toLowerCase()), id + " invented word " + tok.w);
      }
    });
  }

  if (id === "L01") {
    const used = new Set();
    for (const stage of stages) {
      if (stage.kind !== "type") continue;
      for (const line of stage.lines) {
        for (const step of flatten(line.map((token) => compileToken(token, lesson)))) used.add(step === " " ? "space" : step);
      }
    }
    check([...used].every((key) => key === "f" || key === "space"), "L01 types " + [...used].join(","));
    check(used.has("f") && used.has("space"), "L01 is missing f or space");
    check(lesson.allowedLetters === "f", "L01 allowedLetters is " + lesson.allowedLetters);
  }
}

for (const id of ORDER) {
  if (id === "L20") continue;
  const lesson = loaded[id];
  if (!lesson) continue;
  const byWord = new Map();
  const byFile = new Map();
  for (const stage of lesson.stages) {
    if (stage.kind !== "picture") continue;
    for (const picture of pictureList(lesson, stage) || []) {
      const word = String(picture.word).toLowerCase();
      if (!byWord.has(word)) byWord.set(word, []);
      byWord.get(word).push(picture.answer);
      if (!byFile.has(picture.file)) byFile.set(picture.file, []);
      byFile.get(picture.file).push(word + "=" + picture.answer);
    }
  }
  for (const [word, answers] of byWord) {
    check(new Set(answers).size === 1, id + " uses picture " + word + " with different answers: " + answers.join(", "));
  }
  for (const [file, uses] of byFile) {
    const answers = new Set(uses.map((item) => item.split("=")[1]));
    check(answers.size === 1, id + " uses file " + file + " with different answers: " + uses.join(", "));
  }
}

const l20 = loaded.L20;
const l20begin = pictureList(l20, l20.stages[2]).find((picture) => picture.word === "dog");
const l20middle = pictureList(l20, l20.stages[3]).find((picture) => picture.word === "dog");
check(l20begin && l20begin.answer === "Enter" && l20middle && l20middle.answer === "o", "L20 dog pair changed");

const l12 = loaded.L12;
const l12begin = pictureList(l12, l12.stages.find((stage) => stage.id === "begin"));
const l12end = pictureList(l12, l12.stages.find((stage) => stage.id === "end"));
check(!l12begin.some((picture) => picture.word === "fan" || picture.word === "moon"), "L12 begin still shows fan or moon");
check(l12end.some((picture) => picture.word === "fan" && picture.answer === "n"), "L12 end fan is the n picture");
check(l12end.some((picture) => picture.word === "moon" && picture.answer === "n"), "L12 end moon is the n picture");
check(l12begin.some((picture) => picture.word === "bed" && picture.answer === "Enter"), "L12 begin bed");
check(l12begin.some((picture) => picture.word === "map" && picture.answer === "Enter"), "L12 begin map");

for (const word of ["bed", "bell", "cup", "map", "pig"]) {
  check(fs.existsSync(path.join(lessonsTry, "harper", word + ".mp3")), "AUDIO-NEEDED " + word);
}

const l37 = loaded.L37;
const l37text = JSON.stringify(l37);
check(!l37text.includes("awful") && !l37text.includes("awkward"), "L37 still contains awful or awkward");
check(!l37.stages.some((stage) => stage.kind === "picture" && (pictureList(l37, stage) || []).some((picture) => picture.placeholder || picture.missing)), "L37 still has a placeholder picture");

if (errors.length) {
  for (const message of errors) console.error("FAIL " + message);
  console.error(errors.length + " failed");
  process.exit(1);
}

console.log("rules tests passed");
console.log(ORDER.length + " files, " + pictureSlots + " picture slots, " + practiceLines + " long practice lines");
