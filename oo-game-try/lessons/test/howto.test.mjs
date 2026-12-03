/* Every how-to-play word must exist in all 15 languages, and every instruction in the
   40 lessons and 10 reviews must come out in the chosen language. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const loc = path.join(root, "..", "content", "locale");
const require = createRequire(import.meta.url);
const How = require(path.join(root, "howto.js"));
const LANGS = ["en", "ko", "zh-Hans", "ja", "es", "hi", "de", "vi", "pt-BR", "id", "fr", "ar", "tr", "it", "pl"];
const holders = (s) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
const ENGLISH = /\b(Hear|press|Press|Enter key|sound|finger|type|Type|Lesson|Review|Practice|Challenge|Meet|Pictures|is done|On to|wrong|Wrong)\b/;

const files = fs.readdirSync(path.join(root, "data")).filter((f) => /^[LR]\d\d\.json$/.test(f)).sort();
const strings = [];
for (const f of files) {
  const d = JSON.parse(fs.readFileSync(path.join(root, "data", f), "utf8"));
  strings.push(d.title, d.done, d.gateHint);
  if (d.father && d.father.text) strings.push(d.father.text);
  Object.values(d.pictureAsk || {}).forEach((x) => strings.push(x));
  d.stages.forEach((s) => strings.push(s.name));
}
const messages = [
  "Wrong key. It waits. The right key is lit.", "Wrong key. It waits. Press the right key.",
  "Space is not the answer. Press o, or press Enter.", "Not Enter for this picture. Press t, then h.",
  "Not o for this picture. Press Enter.", "Line done.", "Practice is done.",
  "Those letters are one sound. It plays on the last letter.", "s then h is one /sh/ sound. It plays when you press h.",
  "On to Practice.", "On to the way out.", "On to the end.", "Tap Hear it again. The browser held the sound until a tap.",
  "You finished the one before this. Your teacher will open this one.",
  "This one is not open yet. Finish the one before it. Then your teacher will open it.",
];

const en = JSON.parse(fs.readFileSync(path.join(loc, "en.ui.json"), "utf8"));
const howKeys = Object.keys(How.EN);
assert.ok(howKeys.length >= 77);
for (const k of howKeys) assert.equal(en[k], How.EN[k], "en.ui.json has the built-in English for " + k);

let checked = 0;
for (const lang of LANGS) {
  const ui = JSON.parse(fs.readFileSync(path.join(loc, lang + ".ui.json"), "utf8"));
  for (const k of howKeys) {
    assert.equal(typeof ui[k], "string", lang + " is missing " + k);
    assert.ok(ui[k].length > 0, lang + " empty " + k);
    assert.equal(holders(ui[k]), holders(How.EN[k]), lang + " placeholders differ in " + k);
  }
  const h = How.create(lang === "en" ? {} : ui);
  for (const s of strings.concat(messages)) {
    const out = h.say(s);
    checked += 1;
    if (lang === "en") { assert.equal(out, s, "English stays the same: " + s); continue; }
    assert.notEqual(out, s, lang + " left English: " + s);
    const stripped = out.replace(/\b(Enter|Lesson \d+)\b/g, "");
    assert.ok(!ENGLISH.test(stripped), lang + " still has English words: " + out);
  }
}
console.log("howto tests passed (" + checked + " checks, " + howKeys.length + " keys x 15 languages)");
