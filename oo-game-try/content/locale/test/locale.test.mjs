import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..");
const LANGS = [
  "en", "ko", "zh-Hans", "ja", "es", "hi", "de", "vi",
  "pt-BR", "id", "fr", "ar", "tr", "it", "pl",
];
const LRI = "\u2066";
const PDI = "\u2069";
const placeholders = (text) => [...text.matchAll(/\{[A-Za-z0-9_]+\}/g)].map((m) => m[0]);

function load(lang, kind) {
  const name = kind === "line" ? `${lang}.json` : `${lang}.${kind}.json`;
  return JSON.parse(readFileSync(join(dir, name), "utf8"));
}

const lines = Object.fromEntries(LANGS.map((lang) => [lang, load(lang, "line")]));
const ui = Object.fromEntries(LANGS.map((lang) => [lang, load(lang, "ui")]));
const fallback = Object.fromEntries(LANGS.map((lang) => [lang, load(lang, "fallback")]));

const NEW_UI = [
  "ui.stage.meet",
  "ui.stage.practice",
  "ui.stage.pictures",
  "ui.stage.pictures_a",
  "ui.stage.pictures_b",
  "ui.stage.challenge",
  "ui.action.teacher",
  "ui.action.skip",
  "ui.action.check",
  "ui.action.do_again",
  "ui.action.go_to",
  "ui.music.on",
  "ui.music.off",
  "ui.action.tap_to_start",
  "ui.notice.test",
];

const CHANGED_EN = {
  "opening.film.17": "Stay close to me. We have a long flight in the balloon ahead.",
  "start.home.25": "Then let's go. The balloon's first stop is France.",
  "01-france.arrive.03": "It can fly, and we follow in the balloon. But we never give up.",
  "02-amsterdam.key.01": "That rope took my A key! Our sound is a, like in cat.",
  "03-taiwan.arrive.01": "Got it! I fly. Your balloon is slow. I win!",
  "03-taiwan.won.01": "Sparks! Your magnet pulled my keycap away! This is not fair!",
  "05-japan.won.01": "Impossible! My hold is empty! Empty!",
  "14-denmark.key.01": "That sticky pad took my E key! Our sound is e, like in Denmark.",
  "18-shanghai.arrive.01": "So many lights! Shan's key shines on my rope now.",
  "18-shanghai.won.04": "Super! Safe travels in your balloon.",
  "20-oslo.arrive.01": "I'm fast. Your balloon is slow. Otto's key is mine!",
  "20-oslo.arrive.02": "Hey! Dad's balloon flies just fine.",
  "20-oslo.arrive.03": "Thank you, son. An old balloon, but a good heart.",
  "23-prague.won.01": "My castle key! Your magnet pulled it away!",
  "24-hungary.key.01": "That bubble has my U key! Our sound is u, like in cup.",
  "33-yemen.won.01": "My tower key! Your magnet pulled it away!",
  "35-cook-islands.arrive.01": "Palm trees, blue water, and Brook's key on my hook.",
  "35-cook-islands.won.04": "Wonderful! Safe sailing. I mean, safe flying!",
  "37-mawlamyine.arrive.01": "Shiny pagodas, and Zaw's shiny key in my net.",
  "39-bangkok.arrive.01": "Busy city! Nobody saw my scoop take Pong's key.",
  "39-bangkok.key.01": "The scoop has right Shift! Our sound is ng, like in sing.",
};

const OLD_EN = {
  "opening.film.17": "Stay close to me. We have a long walk ahead.",
  "start.home.25": "Then let's go. Our first stop is France.",
  "01-france.arrive.03": "It can fly, and we walk. But we never give up.",
  "03-taiwan.arrive.01": "Got it! I fly. You walk. I win!",
  "03-taiwan.won.01": "Sparks! You pried my claws open! This is not fair!",
  "20-oslo.arrive.02": "Hey! My dad walks just fine.",
  "20-oslo.arrive.03": "Thank you, son. Old legs, but a good heart.",
  "35-cook-islands.won.04": "Wonderful! Safe sailing. I mean, safe walking!",
};

test("only locale json files sit next to this test", () => {
  const names = readdirSync(dir).filter((name) => name.endsWith(".json")).sort();
  const expected = LANGS.flatMap((lang) => [`${lang}.fallback.json`, `${lang}.json`, `${lang}.ui.json`]).sort();
  assert.deepEqual(names, expected);
});

test("every language has every English key, with no empty strings", () => {
  const summary = {};
  for (const lang of LANGS) {
    for (const [kind, pack] of [["line", lines], ["ui", ui], ["fallback", fallback]]) {
      const master = pack.en;
      const local = pack[lang];
      assert.deepEqual(Object.keys(local).sort(), Object.keys(master).sort(), `${lang} ${kind} keys`);
      for (const [key, value] of Object.entries(local)) {
        assert.equal(typeof value, "string", `${lang} ${key}`);
        assert.notEqual(value.trim(), "", `${lang} ${key} empty`);
        const got = placeholders(value).sort();
        const want = placeholders(master[key]).sort();
        assert.deepEqual(got, want, `${lang} ${key} placeholders`);
      }
    }
    const translated = Object.keys(lines.en).filter((key) => {
      const local = lines[lang][key].replaceAll(LRI, "").replaceAll(PDI, "");
      return local !== lines.en[key];
    }).length;
    summary[lang] = {
      line: Object.keys(lines[lang]).length,
      translatedLine: translated,
      keptEnglish: Object.keys(lines.en).length - translated,
      ui: Object.keys(ui[lang]).length,
      fallback: Object.keys(fallback[lang]).length,
    };
  }
  console.log(JSON.stringify(summary, null, 2));
  assert.equal(summary.en.line, 1309);
  assert.equal(summary.en.ui, 147);
  assert.equal(summary.ko.translatedLine > 800, true);
});

test("new shell and lesson labels exist in every language", () => {
  for (const lang of LANGS) {
    for (const key of NEW_UI) {
      assert.equal(typeof ui[lang][key], "string", `${lang} ${key}`);
      assert.notEqual(ui[lang][key].trim(), "");
    }
    assert.equal(ui[lang]["ui.action.teacher"], ui[lang]["ui.teacher.button"]);
    assert.equal(ui[lang]["ui.action.skip"], ui[lang]["ui.teacher.skip"]);
    assert.equal(ui[lang]["ui.action.tap_to_start"], ui[lang]["ui.card.go_phone"]);
    const notice = ui[lang]["ui.notice.test"].replaceAll(LRI, "").replaceAll(PDI, "");
    assert.match(notice, /^TEST\./);
  }
  assert.equal(ui.en["ui.stage.meet"], "Meet the key");
  assert.equal(ui.en["ui.stage.practice"], "Practice");
  assert.equal(ui.en["ui.stage.pictures_a"], "Pictures A");
  assert.equal(ui.en["ui.stage.pictures_b"], "Pictures B");
  assert.equal(ui.en["ui.stage.challenge"], "Challenge");
  assert.equal(ui.en["ui.action.check"], "Check");
  assert.equal(ui.en["ui.action.do_again"], "Do again");
  assert.equal(ui.en["ui.action.go_to"], "Go to");
  assert.equal(ui.en["ui.music.on"], "Music on");
  assert.equal(ui.en["ui.music.off"], "Music off");
});

test("balloon, magnet, and tool lines are the current English", () => {
  for (const [key, text] of Object.entries(CHANGED_EN)) {
    assert.equal(lines.en[key], text);
  }
  for (const lang of LANGS) {
    if (lang === "en") continue;
    for (const [key, old] of Object.entries(OLD_EN)) {
      const bare = lines[lang][key].replaceAll(LRI, "").replaceAll(PDI, "");
      assert.notEqual(bare, old, `${lang} ${key} still has the old English`);
      assert.notEqual(bare, lines.en[key], `${lang} ${key} was left in English`);
    }
  }
});

test("France F-key line matches the current script in every language", () => {
  assert.equal(lines.en["01-france.key.01"], "The drone took my F key! Our sound is f, like in France.");
  const stale = /아버지|父亲|お父|confió|vertraut|tin tưởng|confiou|mempercayakan|confié|ائتمن|emanet etti|affidato|powierzył|सौंप/;
  for (const lang of LANGS) {
    const bare = lines[lang]["01-france.key.01"].replaceAll(LRI, "").replaceAll(PDI, "");
    assert.equal(stale.test(bare), false, `${lang} still has the old father line`);
  }
  assert.equal(lines.id["29-wellington.key.01"].includes("tomboku"), false);
});

const ENDING_V2 = {
  "ending.film.01": "Forty friends, forty keys. Our super keyboard is back together!",
  "ending.film.02": "Clever. But you can't reach me up here, in my station.",
  "ending.film.03": "My station is full of computers. Here, I am stronger than ever.",
  "ending.film.04": "Now type the master key, the last line, on our super keyboard. Go slowly. Every letter, just right.",
  "ending.film.05": "Dad, I can do this.",
  "ending.film.06": "Type all you like, little typist. One wrong letter, and I win.",
  "ending.film.07": "Don't listen to it. Look at each letter. Slow and careful.",
  "ending.film.08": "No. No! My station is falling! This cannot be!",
  "ending.film.09": "Dad, is anyone up there?",
  "ending.film.10": "No one. Only machines. Everyone is safe.",
  "ending.film.11": "Look! The keyboards are working again!",
  "ending.film.12": "You did it, son. Our super keyboard switched it off, and every keyboard on Earth is back.",
  "ending.film.13": "And guess what, Dad? Now I really know some world history!",
};

const TIMER_WORDS = {
  en: ["sixty", "second", "time is up", "countdown", "timer"],
  ko: ["육십", "초", "시간"],
  "zh-Hans": ["六十", "秒", "时间"],
  ja: ["六十", "秒", "時間"],
  es: ["sesenta", "segundo", "tiempo"],
  hi: ["साठ", "सेकंड", "समय"],
  de: ["sechzig", "sekunde", "zeit"],
  vi: ["sáu mươi", "giây", "hết giờ"],
  "pt-BR": ["sessenta", "segundo", "tempo"],
  id: ["enam puluh", "detik", "waktu"],
  fr: ["soixante", "seconde", "temps"],
  ar: ["ستون", "ثانية", "الوقت"],
  tr: ["altmış", "saniye", "süre"],
  it: ["sessanta", "second", "tempo"],
  pl: ["sześćdziesiąt", "sekund", "czas"],
};

const MASTER_KEY = "SUDO OVERRIDE SHUT DOWN ALL ROGUE AI NETWORKS NOW";

test("ending lines match script v2 and have no timer", () => {
  for (const [key, text] of Object.entries(ENDING_V2)) {
    assert.equal(lines.en[key], text);
  }
  for (const lang of LANGS) {
    for (let n = 1; n <= 13; n += 1) {
      const key = `ending.film.${String(n).padStart(2, "0")}`;
      const bare = lines[lang][key].replaceAll(LRI, "").replaceAll(PDI, "");
      const lower = bare.toLowerCase();
      for (const word of TIMER_WORDS[lang]) {
        assert.equal(lower.includes(word), false, `${lang} ${key} has timer word ${word}`);
      }
      if (bare.toUpperCase().includes("SUDO OVERRIDE")) {
        assert.equal(bare, MASTER_KEY, `${lang} ${key} translated the typed master key`);
      }
    }
    assert.notEqual(lines[lang]["ending.film.04"], "Now type the last line on our keyboard. You have sixty seconds.");
    assert.notEqual(lines[lang]["ending.film.07"], "Time is up. That's okay! Breathe. Here are sixty new seconds.");
  }
});

test("Arabic captions isolate every Latin letter and keep punctuation outside", () => {
  for (const pack of [lines.ar, ui.ar, fallback.ar]) {
    for (const [key, value] of Object.entries(pack)) {
      assert.equal(value.split(LRI).length, value.split(PDI).length, key);
      const visible = value.replace(/\{[A-Za-z0-9_]+\}/g, "");
      let depth = 0;
      for (const ch of visible) {
        if (ch === LRI) depth += 1;
        else if (ch === PDI) depth -= 1;
        else if (depth === 0 && /[A-Za-z\u00C0-\u024F]/.test(ch)) {
          assert.fail(`${key} has Latin ${ch} outside an isolate: ${value}`);
        }
      }
      assert.equal(depth, 0, key);
    }
  }
  assert.equal(lines.ar["start.home.04"].includes(`${LRI}F${PDI}.`), true);
  assert.equal(lines.ar["start.home.04"].includes(`${LRI}J${PDI}.`), true);
  assert.equal(lines.ar["01-france.arrive.01"].includes(`${LRI}François${PDI}!`), true);
  assert.equal(lines.ar["01-france.sound.01"], `${LRI}fff${PDI}`);
  assert.equal(lines.ar["38-south-africa.dict.03"], `${LRI}How now brown cow?${PDI}`);
  assert.equal(ui.ar["ui.card.place"].includes("{n}"), true);
  assert.equal(ui.ar["ui.start.press"].includes("{key}"), true);
  assert.equal(ui.ar["ui.start.press"].includes("{finger}"), true);
  assert.equal(fallback.ar["16-lake-titicaca.sound.01"].includes(`${LRI}a-e${PDI}`), true);
  assert.equal(fallback.ar["38-south-africa.sound.01"].includes(`${LRI}ou/ow${PDI}`), true);
});

test("new 3 Dec 2026 lines are present and translated", () => {
  const keys = Object.keys(lines.en).filter((key) =>
    key.includes(".land.") || key.startsWith("review.") || key === "01-france.greet.02" || key.includes(".wrong.")
  );
  assert.equal(lines.en["01-france.land.01"], "Dad, where are we?");
  assert.equal(lines.en["01-france.land.02"], "We're in France!");
  assert.equal(lines.en["23-prague.land.02"], "We are in the Czech Republic!");
  assert.equal(lines.en["25-ghana.land.02"], "We're in Ghana, in Africa!");
  assert.equal(lines.en["review.zap.01"], "You haven't won yet!");
  assert.equal(lines.en["01-france.greet.02"], "Don't worry about my key.");
  assert.equal(lines.en["01-france.wrong.01"], "Wrong key, little typist! Keep looking.");
  for (const lang of LANGS) {
    if (lang === "en") continue;
    for (const key of keys) {
      const bare = lines[lang][key].replaceAll(LRI, "").replaceAll(PDI, "");
      assert.notEqual(bare, "", `${lang} ${key} empty`);
      assert.notEqual(bare, lines.en[key], `${lang} ${key} was left in English`);
    }
  }
});
