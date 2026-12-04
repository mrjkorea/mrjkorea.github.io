/* Independent check of the five words at the bottom of every lesson page.
   Rule: each word contains the lesson's own letter/sound AND uses only
   letters taught up to that lesson. Run: node audit.mjs  (exit 1 on a problem) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadBook } from "./render.mjs";
const here = path.dirname(fileURLToPath(import.meta.url));
const V = "[b-df-hj-np-tv-z]";
const HAS = [null,
  (w) => /f/.test(w), (w) => /a/.test(w), (w) => /t/.test(w), (w) => /c/.test(w), (w) => /j/.test(w),
  (w) => /h/.test(w), (w) => /i/.test(w), (w) => /s/.test(w), (w) => /k/.test(w), (w) => /th/.test(w),
  (w) => /d/.test(w), (w) => /n/.test(w), (w) => /r/.test(w), (w) => /e/.test(w), (w) => /ee/.test(w),
  (w) => new RegExp("a" + V + "{1,2}e$").test(w), (w) => new RegExp("i" + V + "{1,2}e$").test(w),
  (w) => /sh/.test(w), (w) => /ch/.test(w), (w) => /o/.test(w) && !/oo|ow|ou/.test(w),
  (w) => new RegExp("o" + V + "{1,2}e$").test(w), (w) => /l/.test(w), (w) => /p/.test(w),
  (w) => /u/.test(w), (w) => /g/.test(w), (w) => w === "cue" || new RegExp("u" + V + "{1,2}e$").test(w),
  (w) => /m/.test(w), (w) => /b/.test(w), (w) => /w/.test(w), (w) => /wh/.test(w), (w) => /v/.test(w),
  (w) => /qu/.test(w), (w) => /y/.test(w), (w) => /z/.test(w), (w) => /oo/.test(w), (w) => /oo/.test(w),
  (w) => /aw/.test(w), (w) => /ou|ow/.test(w), (w) => /ng/.test(w), (w) => /x/.test(w)];
const book = loadBook();
let bad = 0;
for (const lesson of book.lessons) {
  const raw = JSON.parse(fs.readFileSync(path.join(here, "../lessons/data", lesson.id + ".json"), "utf8"));
  const allowed = new Set((raw.allowedLetters || "").split(""));
  const need = ["th", "sh", "ch", "wh", "qu", "ng", "aw", "ee", "oo"].includes(raw.answerKey) ? raw.answerKey : null;
  for (const w of lesson.words) {
    const text = w.text.toLowerCase();
    const has = HAS[lesson.n](text);
    const letters = [...text].every((c) => allowed.has(c));
    if (!has || !letters) { bad += 1; console.log("BAD", lesson.id, text, has ? "" : "missing sound", letters ? "" : "untaught letter"); }
  }
  console.log(lesson.id, raw.answerKey.padEnd(3), lesson.words.map((w) => w.text + (w.source === "nonsense" ? "*" : "")).join(" "));
}
console.log(bad ? bad + " problem word(s)" : "ALL OK. * = made-up drill word");
process.exit(bad ? 1 : 0);
