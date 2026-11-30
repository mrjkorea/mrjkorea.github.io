/* Fails if a generated lesson breaks the locked curriculum rules.
   Reads oo-lessons-try/data JSON. Does not trust the builder's own audit. */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { soundMatches } from "./model.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data");

const WORDS = new Set(
  zlib.gunzipSync(fs.readFileSync(path.join(root, "test", "words-2-15.txt.gz"))).toString("utf8").split("\n")
);
const REAL_TWO = new Set("at it if in an on up us ox am we be me he my by ax is".split(" "));
const BANNED_TWO = new Set("fa af ta ot od".split(" "));

const LETTERS = {
  L01: "f", L02: "af", L03: "aft", L04: "acft",
  L05: "acfjt", L06: "acfhjt", L07: "acfhijt", L08: "acfhijst",
  L09: "acfhijkst", L10: "acfhijkst", L11: "acdfhijkst", L12: "acdfhijknst",
  L13: "acdfhijknrst", L14: "acdefhijknrst", L15: "acdefhijknrst", L16: "acdefhijknrst",
  L17: "acdefhijknrst", L18: "acdefhijknrst", L19: "acdefhijknrst", L20: "acdefhijknorst",
  L21: "acdefhijknorst", L22: "acdefhijklnorst", L23: "acdefhijklnoprst", L24: "acdefhijklnoprstu",
  L25: "acdefghijklnoprstu", L26: "acdefghijklnoprstu", L27: "acdefghijklmnoprstu", L28: "abcdefghijklmnoprstu",
  L29: "abcdefghijklmnoprstuw", L30: "abcdefghijklmnoprstuw", L31: "abcdefghijklmnoprstuvw", L32: "abcdefghijklmnopqrstuvw",
  L33: "abcdefghijklmnopqrstuvwy", L34: "abcdefghijklmnopqrstuvwyz", L35: "abcdefghijklmnopqrstuvwyz", L36: "abcdefghijklmnopqrstuvwyz",
  L37: "abcdefghijklmnopqrstuvwyz", L38: "abcdefghijklmnopqrstuvwyz", L39: "abcdefghijklmnopqrstuvwyz", L40: "abcdefghijklmnopqrstuvwxyz",
  R01: "acft", R02: "acfhijst", R03: "acdfhijknst", R04: "acdefhijknrst", R05: "acdefhijknorst",
  R06: "acdefhijklnoprstu", R07: "abcdefghijklmnoprstu", R08: "abcdefghijklmnopqrstuvw",
  R09: "abcdefghijklmnopqrstuvwyz", R10: "abcdefghijklmnopqrstuvwxyz"
};

const FOLLOWS = { R01: "L04", R02: "L08", R03: "L12", R04: "L16", R05: "L20", R06: "L24", R07: "L28", R08: "L32", R09: "L36", R10: "L40" };

function load(id) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, id + ".json"), "utf8"));
}

const index = JSON.parse(fs.readFileSync(path.join(dataDir, "index.json"), "utf8"));
const lessons = index.sequence.map(load);
const byId = Object.fromEntries(lessons.map((lesson) => [lesson.id, lesson]));
const curriculum = fs.readFileSync(path.join(root, "curriculum.md"), "utf8");
const audio = fs.readFileSync(path.join(root, "AUDIO-NEEDED.txt"), "utf8");

function typeStages(lesson) {
  return lesson.stages.filter((stage) => stage.kind === "type");
}
function pictureStages(lesson) {
  return lesson.stages.filter((stage) => stage.kind === "picture");
}
function allowedKeys(lesson) {
  const keys = new Set(lesson.allowed_letters.split(""));
  for (const extra of lesson.allowed_other) {
    if (extra === "space") keys.add(" ");
    else if (extra === "shift") keys.add("Shift");
    else keys.add(extra);
  }
  return keys;
}

test("sequence is 40 lessons and 10 reviews, review after every four", () => {
  assert.deepEqual(index.sequence, [
    "L01", "L02", "L03", "L04", "R01",
    "L05", "L06", "L07", "L08", "R02",
    "L09", "L10", "L11", "L12", "R03",
    "L13", "L14", "L15", "L16", "R04",
    "L17", "L18", "L19", "L20", "R05",
    "L21", "L22", "L23", "L24", "R06",
    "L25", "L26", "L27", "L28", "R07",
    "L29", "L30", "L31", "L32", "R08",
    "L33", "L34", "L35", "L36", "R09",
    "L37", "L38", "L39", "L40", "R10"
  ]);
});

test("every lesson and review keeps the locked shape, keys, words, and picture places", () => {
  const problems = [];
  for (const lesson of lessons) {
    const id = lesson.id;
    if (lesson.allowed_letters !== LETTERS[id]) problems.push(id + " allowed " + lesson.allowed_letters);
    if (lesson.stages.length !== 5) problems.push(id + " stages " + lesson.stages.length);
    const ids = lesson.stages.map((stage) => stage.id);
    if (ids[0] !== "meet" || ids[1] !== "practice" || ids[4] !== "challenge") {
      problems.push(id + " stage order " + ids.join(","));
    }
    const pics = pictureStages(lesson);
    if (pics.length !== 2) problems.push(id + " picture places " + pics.length);
    const places = pics.map((stage) => stage.id);
    if (new Set(places).size !== places.length) problems.push(id + " repeated picture place");
    for (const place of places) {
      if (!["begin", "middle", "end"].includes(place)) problems.push(id + " bad place " + place);
    }
    const keys = allowedKeys(lesson);
    let minPractice = Infinity;
    let maxChallenge = 0;
    for (const stage of typeStages(lesson)) {
      const expect = stage.id === "challenge" ? 3 : 5;
      if (stage.lines.length !== expect) problems.push(id + " " + stage.id + " lines " + stage.lines.length);
      for (const line of stage.lines) {
        if (stage.id === "practice") minPractice = Math.min(minPractice, line.keys.length);
        if (stage.id === "challenge") maxChallenge = Math.max(maxChallenge, line.keys.length);
        if (stage.id === "practice" && lesson.allowed_letters.length >= 10) {
          if (line.keys.length < 24 || line.keys.length > 36) {
            problems.push(id + " practice len " + line.keys.length + " " + line.display);
          }
        }
        for (const key of line.keys) {
          if (!keys.has(key)) problems.push(id + " unlearned key " + key + " in " + line.display);
        }
        for (const item of line.items) {
          if (item.t === "word") {
            const w = item.w.toLowerCase();
            if (w === "a") problems.push(id + " standalone a");
            if (w === "wh" || (item.t === "phon" && item.keys === "wh")) problems.push(id + " bare wh");
            if (BANNED_TWO.has(w) || (w.length === 2 && !REAL_TWO.has(w))) problems.push(id + " two-letter bit " + w);
            if (w.length !== 2 && !WORDS.has(w)) problems.push(id + " non-word " + item.w);
            if (w.length === 2 && !WORDS.has(w) && !REAL_TWO.has(w)) problems.push(id + " non-word " + item.w);
          }
          if (item.t === "phon" && item.keys === "wh") problems.push(id + " bare wh");
          if (stage.id === "meet" && item.t === "word") problems.push(id + " word in meet " + item.w);
        }
        if (stage.id === "meet") {
          for (const key of line.keys) {
            if (key !== " " && !lesson.meet_letters.includes(key)) problems.push(id + " meet key " + key);
          }
        }
        const shown = line.display.replaceAll("␣", " space ");
        if (!curriculum.includes(shown)) problems.push(id + " missing from curriculum.md: " + shown);
      }
    }
    if (maxChallenge >= minPractice) problems.push(id + " challenge " + maxChallenge + " not shorter than practice " + minPractice);
    for (const stage of pics) {
      if (stage.pictures.length !== 8) problems.push(id + " " + stage.id + " picture count " + stage.pictures.length);
      if (stage.pictures.every((pic) => pic.answer === "Enter")) problems.push(id + " " + stage.id + " all Enter");
      for (const pic of stage.pictures) {
        if (!soundMatches(pic.word, stage.sound, stage.ask, pic.answer)) {
          problems.push(id + " false place " + stage.ask + " " + pic.word + " " + pic.answer + " " + stage.sound);
        }
        if (stage.ask === "end" && stage.sound === "short-o" && ["hot", "pot", "dot"].includes(pic.word) && pic.answer !== "Enter") {
          problems.push(id + " " + pic.word + " marked as ending in short o");
        }
        for (const bit of pic.word.toLowerCase().split(/[^a-z]+/).filter(Boolean)) {
          if (!WORDS.has(bit)) problems.push(id + " picture non-word " + pic.word);
        }
        const row = pic.word + " — " + pic.answer;
        if (!curriculum.includes(row)) problems.push(id + " picture missing from curriculum.md: " + row);
      }
    }
    if (id.startsWith("R")) {
      if (lesson.father_line !== null) problems.push(id + " review has a father line");
      if (lesson.kind !== "review") problems.push(id + " kind");
      if (LETTERS[id] !== LETTERS[FOLLOWS[id]]) problems.push(id + " new letters vs " + FOLLOWS[id]);
      if (lesson.stage_slug !== "review-inside-drone") problems.push(id + " slug");
      if (!Array.isArray(lesson.review_story) || lesson.review_story.length !== 4) problems.push(id + " review story");
    } else {
      if (!lesson.father_line || !lesson.father_line.startsWith("For ")) problems.push(id + " father");
      if (lesson.kind !== "lesson") problems.push(id + " kind");
      if (!curriculum.includes("Father: " + lesson.father_line)) problems.push(id + " father missing from curriculum.md");
      if (!audio.includes("text: " + lesson.father_line)) problems.push(id + " father missing from AUDIO-NEEDED");
    }
    const order = Number(id.slice(1));
    const early = id.startsWith("L") ? order < 13 : order < 4;
    const beforeShift = id.startsWith("L") ? order < 37 : order < 10;
    for (const stage of typeStages(lesson)) {
      for (const line of stage.lines) {
        if (early && line.keys.includes(".")) problems.push(id + " period too early");
        if (beforeShift && (line.keys.includes("Shift") || line.keys.includes("?"))) problems.push(id + " shift or question too early");
      }
    }
  }
  assert.deepEqual(problems, []);
});

test("L20 matches the locked Oslo lines", () => {
  const lesson = byId.L20;
  assert.equal(lesson.father_line, "For the O key, use your right ring finger.");
  assert.equal(lesson.place, "Oslo, Norway");
  assert.equal(lesson.friend, "Otto");
  assert.equal(lesson.stage_slug, "L20-oslo");
  const meet = lesson.stages[0].lines.map((line) => line.display);
  assert.deepEqual(meet, ["o", "ooo ␣ o", "o ␣ o ␣ o ␣ o", "oo ␣ oo ␣ o", "o ␣ ␣ o ␣ ooo"]);
  assert.deepEqual(lesson.stages[0].lines[1].spoken, ["[short o]", "[short o]", "[short o]", "space", "[short o]"]);
  const practice = lesson.stages[1].lines.map((line) => line.display);
  assert.deepEqual(practice, [
    "o ␣ hot ␣ j ␣ jot ␣ d ␣ dot ␣ not ␣ rot",
    "o ␣ not ␣ dot ␣ hot ␣ o ␣ jot ␣ o ␣ nod",
    "hot ␣ not ␣ dot ␣ jot ␣ rot ␣ nod ␣ o",
    "o ␣ shot ␣ o ␣ hot ␣ not ␣ dot ␣ rot",
    "j ␣ jot ␣ d ␣ dot ␣ o ␣ odd ␣ off ␣ on"
  ]);
  assert.deepEqual(lesson.stages[1].lines[0].spoken, [
    "[short o]", "space", "hot", "space", "the letter J", "space", "jot", "space",
    "the letter D", "space", "dot", "space", "not", "space", "rot"
  ]);
  const shot = lesson.stages[1].lines[3].items.find((item) => item.w === "shot");
  assert.equal(shot.sh, true);
  assert.deepEqual(lesson.stages[4].lines.map((line) => line.display), [
    "o ␣ hot ␣ not",
    "hot ␣ dot ␣ jot",
    "o ␣ dot ␣ hot"
  ]);
  for (const stage of typeStages(lesson)) {
    for (const line of stage.lines) assert.equal(line.keys.includes("."), false);
  }
  const begin = lesson.stages[2];
  const middle = lesson.stages[3];
  assert.equal(begin.id, "begin");
  assert.equal(middle.id, "middle");
  assert.deepEqual(begin.pictures.map((pic) => [pic.word, pic.answer, pic.file, pic.placeholder]), [
    ["ox", "o", "pictures/ox.webp", false],
    ["fish", "Enter", "pictures/fish.webp", false],
    ["otter", "o", "pictures/otter.svg", true],
    ["sun", "Enter", "pictures/sun.webp", false],
    ["octopus", "o", "pictures/octopus.webp", false],
    ["cat", "Enter", "pictures/cat.svg", true],
    ["on", "o", "pictures/on.svg", true],
    ["dog", "Enter", "pictures/dog.svg", true]
  ]);
  assert.deepEqual(middle.pictures.map((pic) => [pic.word, pic.answer, pic.file, pic.placeholder]), [
    ["dog", "o", "pictures/dog.svg", true],
    ["fish", "Enter", "pictures/fish.webp", false],
    ["rock", "o", "pictures/rock.webp", false],
    ["sun", "Enter", "pictures/sun.webp", false],
    ["sock", "o", "pictures/sock.webp", false],
    ["cat", "Enter", "pictures/cat.svg", true],
    ["pot", "o", "pictures/pot.webp", false],
    ["hat", "Enter", "pictures/hat.webp", false]
  ]);
});

test("L35 short oo is one sound per pair, and the first practice line is locked", () => {
  const lesson = byId.L35;
  const meet = lesson.stages[0].lines[0];
  assert.equal(meet.display, "oo");
  assert.deepEqual(meet.spoken, ["[short oo]"]);
  assert.deepEqual(meet.keys, ["o", "o"]);
  for (const line of lesson.stages[0].lines) {
    for (const say of line.spoken) assert.notEqual(say, "[short o]");
  }
  const first = lesson.stages[1].lines[0];
  assert.equal(first.display, "b ␣ book ␣ w ␣ wood ␣ g ␣ good ␣ look");
  assert.equal(first.keys.length, 25);
  assert.deepEqual(first.spoken, [
    "the letter B", "space", "book", "space", "the letter W", "space", "wood", "space",
    "the letter G", "space", "good", "space", "look"
  ]);
});

test("L30 meet is the letter W, with no bare wh item", () => {
  const lesson = byId.L30;
  assert.equal(lesson.father_line, "For wh, type W then H.");
  for (const line of lesson.stages[0].lines) {
    assert.equal(line.display.includes("wh"), false);
    for (const item of line.items) {
      assert.notEqual(item.keys, "wh");
      if (item.t === "letter") assert.equal(item.say, "the letter W");
    }
  }
  const practiceWords = lesson.stages[1].lines.flatMap((line) => line.items.filter((item) => item.t === "word").map((item) => item.w));
  assert.ok(practiceWords.some((word) => word.includes("wh")));
});

test("audio list names every spoken clip", () => {
  const needed = new Set();
  for (const lesson of lessons) {
    for (const stage of lesson.stages) {
      if (stage.kind === "type") {
        for (const line of stage.lines) {
          for (const item of line.items) {
            if (item.t === "phon") needed.add(item.phon);
            else needed.add(item.say);
          }
        }
      } else {
        for (const pic of stage.pictures) needed.add(pic.say);
      }
    }
  }
  const missing = [...needed].filter((text) => text && !audio.includes(text));
  assert.deepEqual(missing, []);
});
