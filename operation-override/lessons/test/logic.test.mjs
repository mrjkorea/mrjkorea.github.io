import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { soundForStage, soundMatches } from "./places.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = path.resolve(root, "../..");
const dataDir = fs.existsSync(path.join(root, "data"))
  ? path.join(root, "data")
  : path.join(repo, "oo-lessons-try", "data");
const context = { console, window: {}, globalThis: {} };
context.window = context;
context.globalThis = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, "catalog.js"), "utf8"), context);
vm.runInContext(fs.readFileSync(path.join(root, "engine.js"), "utf8"), context);
const OO = context.OO;
const Catalog = context.OOCatalog;

function load(name) {
  return OO.createLesson(OO.compileLesson(JSON.parse(fs.readFileSync(path.join(dataDir, name), "utf8"))));
}

function keysOf(api, line) {
  return api.flatten(line).map((step) => (step.key === " " ? "space" : step.key)).join(",");
}

function effectTypes(out) {
  return (out.effects || []).map((effect) => effect.type);
}

const L20 = load("L20.json");
const meet = L20.STAGES[0].lines;
const practice = L20.STAGES[1].lines;
const challenge = L20.STAGES[4].lines;
const specs = (api, lines) => lines.map((line) => api.lineSpec(line));

assert.deepEqual(specs(L20, meet), [
  "o",
  "ooo ␣ o",
  "o ␣ o ␣ o ␣ o",
  "oo ␣ oo ␣ o",
  "o ␣ ␣ o ␣ ooo"
]);
assert.deepEqual(specs(L20, practice), [
  "o ␣ hot ␣ j ␣ jot ␣ d ␣ dot ␣ not ␣ rot",
  "o ␣ not ␣ dot ␣ hot ␣ o ␣ jot ␣ o ␣ nod",
  "hot ␣ not ␣ dot ␣ jot ␣ rot ␣ nod ␣ o",
  "o ␣ shot ␣ o ␣ hot ␣ not ␣ dot ␣ rot",
  "j ␣ jot ␣ d ␣ dot ␣ o ␣ odd ␣ off ␣ on"
]);
assert.equal(keysOf(L20, practice[0]), "o,space,h,o,t,space,j,space,j,o,t,space,d,space,d,o,t,space,n,o,t,space,r,o,t");
assert.equal(L20.flatten(practice[0]).length, 25);
assert.equal(L20.flatten(practice[1]).length, 25);
assert.equal(L20.flatten(practice[2]).length, 25);
assert.equal(L20.flatten(practice[3]).length, 24);
assert.equal(L20.flatten(practice[4]).length, 24);
assert.deepEqual(specs(L20, challenge), [
  "o ␣ hot ␣ not",
  "hot ␣ dot ␣ jot",
  "o ␣ dot ␣ hot"
]);
assert.equal(L20.spokenParts(practice[0]).map((p) => p.text).join(" "),
  "[short o] space hot space the letter J space jot space the letter D space dot space not space rot");

for (const stage of L20.STAGES) {
  if (!stage.lines) continue;
  for (const line of stage.lines) {
    const keys = L20.spokenItems(line).reduce((sum, item) => sum + item.keys, 0);
    assert.equal(keys, L20.flatten(line).length);
    assert.equal(L20.spokenItems(line).length, L20.spokenParts(line).length);
    for (const step of L20.flatten(line)) {
      if (step.key === " ") continue;
      assert.equal(L20.lesson.allowedLetters.includes(step.key), true, step.key);
    }
    for (const item of L20.spokenItems(line)) assert.notEqual(item.part.text, "a");
  }
}

const shot = L20.flatten(practice[3]);
const shAt = shot.findIndex((step) => step.tok.w === "shot");
assert.equal(shot[shAt].key, "s");
assert.equal(L20.soundForStep(shot[shAt]).reason, "sh-wait");
assert.equal(L20.soundForStep(shot[shAt + 1]).url.endsWith("sounds/18-sh.mp3"), true);
assert.equal(L20.soundForStep(shot[shAt + 1]).kind, "phonetic");
assert.equal(String(L20.soundForStep(shot[shAt]).url || "").includes("08-s.mp3"), false);
assert.equal(String(L20.soundForStep(shot[shAt + 1]).url).includes("06-h.mp3"), false);
assert.equal(L20.itemAtKey(practice[3], shAt).item.part.text, "shot");
assert.equal(L20.itemAtKey(practice[3], shAt).item.keys, 4);
const jot = L20.flatten(practice[0]).find((step) => step.tok.w === "jot");
assert.equal(L20.soundForStep(jot).kind, "in-word");

let state = L20.newState(0);
assert.equal(L20.currentSpeech(state).text, "[short o]");
let out = L20.applyKey(state, "o");
assert.equal(effectTypes(out).includes("hear-item"), true);
assert.equal(effectTypes(out).includes("hear-line"), false);
state = out.state;
assert.equal(state.itemIndex, 1);
out = L20.applyKey(state, "o");
state = out.state;
const beforeWrong = { itemIndex: state.itemIndex, keyIndex: state.keyIndex };
out = L20.applyKey(state, "x");
state = out.state;
assert.equal(state.itemIndex, beforeWrong.itemIndex);
assert.equal(state.keyIndex, beforeWrong.keyIndex);
assert.match(state.message, /It waits/);
assert.equal(effectTypes(out).includes("drone-tease"), true);
assert.equal(effectTypes(out).includes("replay-item"), false);

function typeLine(api, s, line) {
  for (const step of api.flatten(line)) {
    const wrong = api.applyKey(s, step.key === "o" ? "x" : "o");
    assert.equal(wrong.state.keyIndex, s.keyIndex);
    assert.equal(wrong.state.itemIndex, s.itemIndex);
    assert.equal(effectTypes(wrong).includes("replay-item"), false);
    assert.equal(effectTypes(wrong).includes("drone-tease"), true);
    assert.equal(effectTypes(wrong).includes("boy-happy"), false);
    assert.equal(effectTypes(wrong).includes("drone-upset"), false);
    const plan = OO.effectPlan(wrong.effects);
    assert.equal(plan.tease.endsWith("tease-01.mp3") || plan.tease.includes("tease-"), true);
    assert.equal(plan.happy, null);
    assert.equal(plan.upset, null);
    s = api.applyKey(s, step.key).state;
  }
  return s;
}

state = L20.newState(1);
out = L20.applyKey(state, "o");
state = out.state;
assert.equal(L20.currentSpeech(state).text, "space");
out = L20.applyKey(state, " ");
assert.equal(out.effects.some((effect) => effect.type === "key-sound"), false);
assert.equal(L20.soundForStep(L20.flatten(practice[0])[1]).reason, "space-once");
state = out.state;
assert.equal(L20.currentSpeech(state).text, "hot");
out = L20.applyKey(state, "h");
assert.equal(effectTypes(out).includes("hear-item"), false);
state = out.state;
out = L20.applyKey(state, "o");
state = out.state;
out = L20.applyKey(state, "t");
assert.equal(effectTypes(out).includes("hear-item"), true);
state = out.state;

state = L20.newState(1);
for (const line of practice) state = typeLine(L20, state, line);
assert.equal(state.phase, "stage-clear");
assert.equal(L20.progressOf(state), 1);
assert.equal(L20.boyAtDrone(state), true);

state = L20.newState(4);
assert.equal(L20.lineHidden(state), true);
out = L20.applyKey(state, "x");
state = out.state;
assert.equal(L20.lineHidden(state), false);
assert.equal(state.keyIndex, 0);
assert.equal(state.itemIndex, 0);
assert.match(state.message, /It waits/);
state = L20.applyKey(state, "o").state;
const mid = { itemIndex: state.itemIndex, keyIndex: state.keyIndex };
out = L20.applyKey(state, "x");
state = out.state;
assert.equal(state.itemIndex, mid.itemIndex);
assert.equal(state.keyIndex, mid.keyIndex);
assert.equal(effectTypes(out).includes("drone-tease"), true);

state = L20.newState(2);
assert.equal(L20.currentSpeech(state).text, "ox");
assert.deepEqual(L20.PICTURES_BEGIN.map((p) => p.word + " " + p.answer), [
  "ox o", "fish Enter", "otter o", "sun Enter", "octopus o", "cat Enter", "on o", "dog Enter"
]);
assert.equal(L20.PICTURES_BEGIN.every((p) => p.answer === "Enter"), false);
assert.equal(L20.PICTURES_MIDDLE.every((p) => p.answer === "Enter"), false);
assert.equal(L20.applyKey(state, " ").state.itemIndex, 0);
assert.match(L20.applyKey(state, " ").state.message, /Space is not/);
const pictureWrong = L20.applyKey(state, "x");
assert.equal(pictureWrong.state.itemIndex, state.itemIndex);
assert.equal(pictureWrong.state.keyIndex, state.keyIndex);
assert.equal(pictureWrong.state.picturePrefix, state.picturePrefix);
assert.equal(effectTypes(pictureWrong).includes("drone-tease"), true);
assert.equal(effectTypes(pictureWrong).includes("replay-item"), false);
out = L20.applyKey(state, "o");
state = out.state;
assert.equal(state.itemIndex, 1);
assert.deepEqual(L20.PICTURES_MIDDLE.map((p) => p.word + " " + p.answer), [
  "dog o", "fish Enter", "rock o", "sun Enter", "sock o", "cat Enter", "pot o", "hat Enter"
]);
state = L20.newState(3);
assert.equal(L20.FATHER_LINE, "For the O key, use your right ring finger.");
out = L20.applyKey(state, "o");
assert.equal(out.state.itemIndex, 1);
assert.equal(L20.applyKey(out.state, "o").state.itemIndex, 1);
assert.match(L20.applyKey(out.state, "o").state.message, /Press Enter/);

assert.equal(L20.startLesson().phase, "gate");
assert.equal(L20.keyboardVisible(L20.startLesson()), false);
const father = L20.beginLesson(L20.startLesson());
assert.equal(father.state.phase, "father");
assert.equal(L20.keyboardVisible(father.state), false);
assert.equal(father.effects.some((effect) => effect.type === "father-line" && effect.text === "For the O key, use your right ring finger."), true);
const opened = L20.continueLesson(father.state);
assert.equal(opened.state.phase, "play");
assert.equal(L20.stageOf(opened.state).id, "meet");
assert.equal(L20.keyboardVisible(opened.state), false);

let keys = L20.newState(0);
let missed = L20.applyKey(keys, "x");
assert.equal(L20.keyboardVisible(missed.state), true);
assert.equal(L20.keyboardVisible(L20.applyKey(missed.state, "o").state), false);
assert.equal(L20.keyboardVisible(L20.applyKey(L20.newState(2), "x").state), false);
missed = L20.applyKey(L20.newState(4), "x");
assert.equal(L20.lineHidden(missed.state), false);
assert.equal(L20.keyboardVisible(missed.state), true);

const firstLine = L20.applyKey(L20.newState(0), "o");
assert.equal(firstLine.effects.some((effect) => effect.type === "boy-happy" && effect.url === "voice/boy/happy-01.mp3"), true);
assert.equal(firstLine.effects.some((effect) => effect.type === "drone-tease"), false);
const winPlan = OO.effectPlan(firstLine.effects);
assert.equal(winPlan.happy, "voice/boy/happy-01.mp3");
assert.equal(winPlan.tease, null);
const teased = L20.applyKey(L20.newState(1), "x");
assert.equal(teased.effects.some((effect) => effect.type === "drone-tease" && effect.url === "voice/drone/tease-01.mp3"), true);
assert.equal(teased.effects.some((effect) => effect.type === "boy-happy"), false);
assert.equal(OO.effectPlan(teased.effects).happy, null);

let meetDone = L20.newState(0);
let meetLast = null;
for (const line of L20.STAGES[0].lines) {
  for (const step of L20.flatten(line)) meetLast = L20.applyKey(meetDone, step.key), meetDone = meetLast.state;
}
assert.equal(meetDone.phase, "stage-clear");
assert.equal(L20.boyAtDrone(meetDone), true);
assert.equal(meetLast.effects.some((effect) => effect.type === "boy-happy"), true);
assert.equal(meetLast.effects.some((effect) => effect.type === "drone-upset"), true);
assert.equal(OO.effectPlan(meetLast.effects).tease, null);
assert.equal(OO.effectPlan(meetLast.effects).upset.includes("upset-"), true);

function playStage(api, s) {
  const stage = api.stageOf(s);
  let guard = 0;
  while (s.phase === "play" && guard < 500) {
    if (stage.kind === "type") s = api.applyKey(s, api.flatten(stage.lines[s.itemIndex])[s.keyIndex].key).state;
    else {
      const answer = stage.pictures[s.itemIndex].answer;
      const key = answer === "Enter" ? "Enter" : answer.charAt(s.keyIndex || 0);
      s = api.applyKey(s, key).state;
    }
    guard += 1;
  }
  assert.equal(s.phase, "stage-clear");
  return s;
}

let lesson = L20.beginLesson(L20.startLesson()).state;
const seen = ["father"];
lesson = L20.continueLesson(lesson).state;
seen.push(L20.stageOf(lesson).id);
while (lesson.phase !== "all-clear") {
  lesson = playStage(L20, lesson);
  assert.equal(L20.boyAtDrone(lesson), true);
  seen.push(L20.stageOf(lesson).id + "-clear");
  lesson = L20.continueLesson(lesson).state;
  if (lesson.phase !== "all-clear") assert.equal(L20.boyAtDrone(lesson), false);
  seen.push(lesson.phase === "all-clear" ? "done" : L20.stageOf(lesson).id);
}
assert.deepEqual(seen, [
  "father", "meet", "meet-clear", "practice", "practice-clear",
  "begin", "begin-clear", "middle", "middle-clear", "challenge", "challenge-clear", "done"
]);

const both = OO.effectPlan([
  { type: "boy-happy", url: "voice/boy/happy-01.mp3" },
  { type: "drone-tease", url: "voice/drone/tease-01.mp3" },
  { type: "drone-upset", url: "voice/drone/upset-01.mp3" },
  { type: "hear-item" }
]);
assert.equal(both.tease, null);
assert.equal(both.happy.includes("happy"), true);
assert.equal(both.upset.includes("upset"), true);
assert.equal(both.hear, true);

const chain = OO.createSpeechChain();
let keyDone = "";
let happyPlayed = false;
let heard = false;
let releaseKey = null;
const keyGate = new Promise((resolve) => { releaseKey = resolve; });
const first = OO.runPlan(chain, { keySound: { kind: "phonetic" }, happy: "happy", hear: true }, {
  key() {
    return new Promise((resolve) => {
      chain.track(() => { keyDone = "stopped"; resolve("stopped"); });
      keyGate.then(() => resolve("ok"));
    });
  },
  voice() { happyPlayed = true; return Promise.resolve("ok"); },
  hear() { heard = true; }
});
await Promise.resolve();
assert.equal(happyPlayed, false);
chain.stopKey();
await first;
assert.equal(keyDone, "stopped");
assert.equal(happyPlayed, true);
assert.equal(heard, true);

let upsetDone = false;
let advanced = false;
const hold = {};
hold.promise = new Promise((resolve) => { hold.resolve = resolve; });
OO.runPlan(chain, { happy: "happy", upset: "upset", sting: "sfx/win.mp3" }, {
  key() { return Promise.resolve(); },
  voice(url) {
    if (url === "upset") return hold.promise.then(() => { upsetDone = true; });
    return Promise.resolve("ok");
  },
  hear() { heard = true; }
});
const idle = chain.whenIdle().then(() => { advanced = true; });
await Promise.resolve();
await Promise.resolve();
assert.equal(upsetDone, false);
assert.equal(advanced, false);
hold.resolve();
await idle;
assert.equal(upsetDone, true);
assert.equal(advanced, true);

const review = load("R05.json");
assert.equal(review.FATHER_LINE, "");
assert.equal(review.lesson.kind, "review");
assert.equal(review.lesson.father, null);
let film = review.beginLesson(review.startLesson());
assert.equal(film.state.phase, "film");
assert.equal(film.state.beat, "zap");
assert.deepEqual(Array.from(OO.REVIEW_OPEN), ["zap", "transfer", "inside"]);
assert.deepEqual(Array.from(OO.REVIEW_END), ["explode", "pop", "rebuild"]);
film = review.advanceFilm(film.state);
assert.equal(film.state.beat, "transfer");
film = review.advanceFilm(film.state);
assert.equal(film.state.beat, "inside");
film = review.advanceFilm(film.state);
assert.equal(film.state.phase, "play");
assert.equal(film.effects.some((effect) => effect.type === "enter-inside"), true);
let reviewState = film.state;
const reviewSeen = ["inside"];
while (reviewState.phase !== "all-clear") {
  if (reviewState.phase === "play") {
    reviewState = playStage(review, reviewState);
    assert.equal(review.boyAtDrone(reviewState), true);
    reviewSeen.push(review.stageOf(reviewState).id + "-clear");
  }
  const step = reviewState.phase === "film" ? review.advanceFilm(reviewState) : review.continueLesson(reviewState);
  reviewState = step.state;
  if (reviewState.phase === "film") reviewSeen.push(reviewState.beat);
  else if (reviewState.phase === "play") reviewSeen.push(review.stageOf(reviewState).id);
  else reviewSeen.push("done");
}
assert.deepEqual(reviewSeen, [
  "inside", "meet-clear", "practice", "practice-clear", "begin", "begin-clear",
  "middle", "middle-clear", "challenge", "challenge-clear", "explode", "pop", "rebuild", "done"
]);
assert.equal(reviewSeen.indexOf("explode") < reviewSeen.indexOf("pop"), true);
assert.equal(reviewSeen.indexOf("pop") < reviewSeen.indexOf("rebuild"), true);
assert.equal(reviewSeen.indexOf("rebuild") < reviewSeen.indexOf("done"), true);
assert.equal(reviewState.phase, "all-clear");
assert.equal(reviewState.message, "");
assert.notEqual(review.lesson.done, "");
assert.notEqual(reviewState.message, review.lesson.done);
for (const stage of review.STAGES) {
  if (stage.kind !== "type") continue;
  for (const line of stage.lines) {
    for (const step of review.flatten(line)) {
      if (step.key === " " || step.key === ".") continue;
      assert.equal(review.lesson.allowedLetters.includes(step.key), true, step.key);
    }
  }
}
assert.equal(review.flatten(review.STAGES[1].lines[0]).length >= 24, true);
assert.equal(review.flatten(review.STAGES[1].lines[0]).length <= 36, true);
assert.equal(review.flatten(review.STAGES[4].lines[0]).length < review.flatten(review.STAGES[1].lines[0]).length, true);

const sample = load("SAMPLE.json");
assert.equal(sample.STAGES.length, 5);
assert.equal(sample.STAGES.filter((stage) => stage.kind === "picture").length, 2);

assert.equal(OO.notReadyCopy("L03"), "L03 is not ready. The file data/L03.json is not in this folder yet.");
assert.equal(Catalog.sequence.length, 50);
assert.deepEqual(Array.from(Catalog.sequence).slice(0, 5), ["L01", "L02", "L03", "L04", "R01"]);
assert.deepEqual(Array.from(Catalog.sequence).slice(5, 10), ["L05", "L06", "L07", "L08", "R02"]);
assert.deepEqual(Array.from(Catalog.sequence).slice(45), ["L37", "L38", "L39", "L40", "R10"]);
assert.deepEqual(Array.from(Catalog.get("L20").music.notes), [220, 247, 262, 294, 330, 294, 262, 247, 196, 220, 247, 220]);
assert.equal(Catalog.get("L20").music.stepMs, 420);
for (const id of Catalog.letters) {
  const row = Catalog.get(id);
  assert.equal(fs.existsSync(path.join(repo, "operation-override/assets/stages", row.slug + ".webp")), true, row.slug);
  assert.equal(fs.existsSync(path.join(repo, "operation-override/assets/stages", row.slug + "-loop.mp4")), true, row.slug);
}
assert.equal(Catalog.get("R05").zapId, "L20");
assert.equal(fs.existsSync(path.join(root, "review/inside-drone.webp")), true);
for (const name of ["otter.webp", "cat.webp", "on.webp", "dog.webp"]) {
  assert.equal(fs.existsSync(path.join(root, "pictures", name)), true, name);
}
const player = fs.readFileSync(path.join(root, "player.js"), "utf8");
assert.equal(player.includes("speech.stopKey"), true);
assert.equal(player.includes("state.message !== lesson.done"), true);
assert.equal(player.includes("whenIdle"), true);
assert.equal(player.includes("speechSynthesis"), false);
assert.equal(player.includes("fish.audio"), false);
assert.equal(player.includes("1600"), true);
const html = fs.readFileSync(path.join(root, "play.html"), "utf8");
assert.equal(html.includes("This is a test") || player.includes("This is a test"), true);
assert.equal(player.includes("CC BY-NC"), true);
assert.equal(player.includes("Not cleared for the finished game"), true);

const DICT = new Set(zlib.gunzipSync(fs.readFileSync(path.join(root, "test", "words-2-15.txt.gz"))).toString("utf8").split("\n").map((word) => word.trim().toLowerCase()).filter(Boolean));
const FOLLOW = { R01: "L04", R02: "L08", R03: "L12", R04: "L16", R05: "L20", R06: "L24", R07: "L28", R08: "L32", R09: "L36", R10: "L40" };
const BITS = new Set(["ae", "ie", "oe", "ue"]);
function lessonNumber(id) { return Number(id.slice(1)); }
function allowsPeriod(id) { return id.startsWith("L") ? lessonNumber(id) >= 13 : lessonNumber(id) >= 4; }
function allowsShift(id) { return id.startsWith("L") ? lessonNumber(id) >= 37 : id === "R10"; }

const loaded = {};
for (const id of Catalog.sequence) {
  const raw = JSON.parse(fs.readFileSync(path.join(dataDir, id + ".json"), "utf8"));
  const api = load(id + ".json");
  loaded[id] = { raw, api };
  assert.equal(api.STAGES.length, 5, id);
  assert.equal(api.STAGES.filter((stage) => stage.kind === "picture").length, 2, id);
  if (id.startsWith("R")) {
    assert.equal(raw.father, null, id);
    assert.equal(api.FATHER_LINE, "", id);
    for (const ch of raw.allowedLetters) assert.equal(loaded[FOLLOW[id]].raw.allowedLetters.includes(ch), true, id + " " + ch);
  } else {
    assert.equal(typeof raw.father.text, "string");
    assert.equal(raw.father.text.includes("\n"), false);
  }
  let state = api.beginLesson(api.startLesson()).state;
  if (state.phase === "father") state = api.continueLesson(state).state;
  let guard = 0;
  while (state.phase !== "all-clear") {
    assert.equal(guard++ < 30, true, id + " did not finish");
    if (state.phase === "play") state = playStage(api, state);
    else if (state.phase === "stage-clear") state = api.continueLesson(state).state;
    else if (state.phase === "film") state = api.advanceFilm(state).state;
    else assert.fail(id + " " + state.phase);
  }
  for (const stage of api.STAGES) {
    if (stage.kind === "picture") {
      const answers = stage.pictures.map((picture) => picture.answer);
      assert.equal(answers.every((answer) => answer === "Enter"), false, id + " " + stage.name);
      assert.equal(answers.includes("Enter"), true, id + " " + stage.name);
      const sound = id === "L20" ? "" : soundForStage(id, stage);
      for (const picture of stage.pictures) {
        if (sound) assert.equal(soundMatches(picture.word, sound, stage.ask, picture.answer), true, id + " " + stage.ask + " " + picture.word + " " + picture.answer);
        if (!picture.placeholder) {
          const rel = picture.file.startsWith("../") ? picture.file.slice(3) : path.join("oo-lessons-try", picture.file);
          assert.equal(fs.existsSync(path.join(repo, rel)), true, picture.file);
        }
      }
      continue;
    }
    stage.lines.forEach((line, index) => {
      const steps = api.flatten(line);
      if ((raw.allowedLetters.length >= 10 || id === "L10") && stage.id === "practice") {
        assert.equal(steps.length >= 24 && steps.length <= 36, true, id + " practice " + (index + 1) + " has " + steps.length);
      }
      let prev = "";
      for (const step of steps) {
        if (step.key === " ") { prev = step.key; continue; }
        if (step.key === ".") assert.equal(allowsPeriod(id), true, id);
        else if (step.key === "Shift" || step.key === "?") assert.equal(allowsShift(id), true, id + " " + step.key);
        else assert.equal(raw.allowedLetters.includes(step.key), true, id + " " + step.key);
        if (step.key === "?") assert.equal(prev, "Shift", id);
        prev = step.key;
      }
      for (let i = 0; i < steps.length; i += 1) {
        if (steps[i].key !== "Shift") continue;
        const next = steps[i + 1] && steps[i + 1].key;
        assert.equal(next === "?" || /^[a-z]$/.test(next || ""), true, id);
      }
      for (const item of api.spokenItems(line)) assert.notEqual(item.part.text, "a", id);
      for (const tok of line) {
        const word = typeof tok === "string" ? tok : tok && tok.t === "word" ? tok.w : "";
        if (tok && tok.t === "word") assert.equal(BITS.has(tok.w), false, id + " " + tok.w);
        if (!word || word.length < 2 || word === "Shift" || (tok && tok.loneDigraph)) continue;
        assert.equal(DICT.has(word), true, id + " invented " + word);
      }
    });
  }
  assert.equal(JSON.stringify(raw.stages).includes('"ae"'), false, id);
  assert.equal(JSON.stringify(raw.stages).includes('"ie"'), false, id);
  assert.equal(JSON.stringify(raw.stages).includes('"oe"'), false, id);
  assert.equal(JSON.stringify(raw.stages).includes('"ue"'), false, id);
}

const l16 = loaded.L16.api;
assert.equal(l16.FATHER_LINE, "For a-e, type A, then a quiet E.");
assert.equal(l16.flatten(l16.STAGES[0].lines[0]).map((step) => step.key).join(","), "a");
assert.equal(l16.currentSpeech(l16.newState(0)).text, "[long a]");
assert.equal(l16.soundForStep(l16.flatten(l16.STAGES[0].lines[0])[0]).url.endsWith("16-long-a.mp3"), true);
assert.equal(loaded.L17.api.currentSpeech(loaded.L17.api.newState(0)).text, "[long i]");
assert.equal(loaded.L21.api.currentSpeech(loaded.L21.api.newState(0)).text, "[long o]");
assert.equal(loaded.L26.api.currentSpeech(loaded.L26.api.newState(0)).text, "[long u]");
assert.equal(loaded.L21.api.STAGES[1].lines.some((line) => line.some((tok) => tok && tok.w === "oe")), false);
assert.equal(loaded.L26.api.STAGES[1].lines.some((line) => line.some((tok) => tok && tok.w === "ue")), false);

const l30 = loaded.L30.api;
assert.equal(l30.FATHER_LINE, "For wh, type W then H.");
assert.equal(l30.flatten(l30.STAGES[0].lines[0]).map((step) => step.key).join(","), "w,h");
assert.equal(l30.currentSpeech(l30.newState(0)).text, "[w]");
assert.equal(l30.currentSpeech(l30.newState(0)).kind, "phonetic");
const l10 = loaded.L10.api;
assert.equal(l10.currentSpeech(l10.newState(0)).kind, "phonetic");
assert.notEqual(l10.currentSpeech(l10.newState(0)).text, "th");

assert.equal(loaded.L13.api.FATHER_LINE, "For the R key, use your left pointer finger.");
assert.equal(loaded.L32.api.FATHER_LINE, "For qu, type Q then U.");
const l32 = loaded.L32.api;
const quMeet = l32.STAGES[0].lines[0];
const quPractice = l32.STAGES[1].lines[0];
assert.equal(l32.lineSpec(quMeet), "qu");
assert.equal(l32.spokenItems(quMeet).length, 1);
assert.equal(l32.spokenItems(quMeet)[0].keys, 2);
assert.equal(l32.spokenItems(quMeet)[0].part.text, "the letter Q");
assert.equal(l32.flatten(quMeet).map((step) => step.key).join(","), "q,u");
assert.equal(l32.lineSpec(quPractice).startsWith("qu "), true);
assert.equal(l32.spokenItems(quPractice)[0].keys, 2);
assert.equal(l32.spokenItems(quPractice)[0].part.text, "the letter Q");
assert.equal(l32.spokenItems(quPractice)[2].part.text, "the");
const queenAt = l32.flatten(quPractice).findIndex((step) => step.tok.w === "queen" && step.key === "q");
assert.equal(l32.itemAtKey(quPractice, queenAt).item.part.text, "queen");
assert.notEqual(l32.soundForStep(l32.flatten(quPractice)[queenAt]).text, "the letter Q");
let quState = l32.newState(0);
assert.equal(l32.currentSpeech(quState).text, "the letter Q");
quState = l32.applyKey(quState, "q").state;
assert.equal(quState.itemIndex, 0);
assert.equal(quState.keyIndex, 1);
assert.equal(l32.currentSpeech(quState).text, "the letter Q");
const r08qu = loaded.R08.api.STAGES[0].lines[0];
const r08item = loaded.R08.api.spokenItems(r08qu).find((item) => item.part.text === "the letter Q");
assert.equal(r08item.keys, 2);
assert.equal(loaded.R08.api.lineSpec(r08qu).includes("qu"), true);
assert.equal(loaded.R08.api.lineSpec(r08qu).includes("q u"), false);
assert.equal(loaded.L37.api.FATHER_LINE, "For aw, type A then W.");
assert.equal(loaded.L37.api.currentSpeech(loaded.L37.api.newState(1)).text, "shift");

const l35 = loaded.L35.api;
assert.deepEqual(Array.from(l35.STAGES.map((stage) => stage.name)), ["Meet the key", "Practice", "Pictures middle A", "Pictures middle B", "Challenge"]);
for (const stage of l35.STAGES.filter((item) => item.kind === "picture")) {
  assert.equal(stage.ask, "middle");
  const yes = stage.pictures.filter((picture) => picture.answer === "oo").map((picture) => picture.word);
  assert.equal(yes.includes("moon") || yes.includes("zoo") || yes.includes("oops"), false);
  assert.equal(yes.length >= 4, true);
}

const l18 = loaded.L18.api;
const picAt = l18.STAGES.findIndex((stage) => stage.kind === "picture");
let picture = l18.newState(picAt);
assert.equal(picture.itemIndex, 0);
const whole = l18.applyKey(picture, "sh");
assert.equal(whole.state.itemIndex, 0);
assert.equal(whole.state.phase, "play");
assert.deepEqual(Array.from(l18.pictureChoices(picture)), ["s"]);
picture = l18.applyKey(picture, "s").state;
assert.equal(picture.itemIndex, 0);
assert.equal(picture.keyIndex, 1);
assert.deepEqual(Array.from(l18.pictureChoices(picture)), ["h"]);
picture = l18.applyKey(picture, "h").state;
assert.equal(picture.itemIndex, 1);

const l38 = loaded.L38.api;
const ouStage = l38.STAGES.findIndex((stage) => stage.kind === "picture");
const ouPicture = l38.STAGES[ouStage].pictures.findIndex((picture) => picture.answer === "ou" || picture.answer === "ow");
let either = l38.newState(ouStage);
while (either.itemIndex < ouPicture) either = l38.applyKey(either, "Enter").state;
const listed = l38.STAGES[ouStage].pictures[ouPicture].answer;
const other = listed === "ou" ? "w" : "u";
either = l38.applyKey(either, "o").state;
either = l38.applyKey(either, other).state;
assert.equal(either.itemIndex, ouPicture + 1);

assert.equal(player.includes('tok.key === "Shift"'), true);
const needed = fs.readFileSync(path.join(root, "AUDIO-NEEDED.txt"), "utf8");
assert.equal(needed.includes("harper/the-letter-b.mp3"), true);
assert.equal(needed.includes("harper/letter-b.mp3"), false);
assert.equal(needed.includes("a79698cbbba6435d86ee335fbd999c41"), true);
assert.equal(needed.includes("oo-lessons-try/voice/dad/father-l01.mp3"), true);
assert.equal(needed.includes("oslo-try/voice/dad/father-l01.mp3"), false);
assert.equal(needed.includes("oslo-try/voice/dad/father-o.mp3"), true);
assert.equal(needed.includes("oo-lessons-try/sounds/02-short-a.mp3"), true);
assert.equal(needed.includes("oo-lessons-try/harper/hot.mp3"), false);

vm.runInContext(fs.readFileSync(path.join(root, "player.js"), "utf8"), context);
const asset = context.OOAsset;
const asked = (url) => Array.from(asset.assetCandidates(url));
assert.deepEqual(asked("voice/dad/father-l01.mp3"), [
  "../../oo-lessons-try/voice/dad/father-l01.mp3"
]);
assert.deepEqual(asked("../oslo-try/voice/dad/father-o.mp3"), [
  "../../oslo-try/voice/dad/father-o.mp3"
]);
assert.deepEqual(asked("../oslo-try/harper/hot.mp3"), [
  "../../oslo-try/harper/hot.mp3"
]);
assert.deepEqual(asked("../oslo-try/sounds/02-short-a.mp3"), [
  "../../oo-lessons-try/sounds/02-short-a.mp3"
]);
assert.deepEqual(asked("../oslo-try/sounds/20-short-o.mp3"), [
  "../../oslo-try/sounds/20-short-o.mp3"
]);
assert.deepEqual(asked("../oslo-try/harper/the-letter-b.mp3"), [
  "../../oo-lessons-try/harper/the-letter-b.mp3"
]);
assert.equal(asset.assetUrl("sfx/click.mp3"), "../../oslo-try/sfx/click.mp3");
assert.equal(asset.assetUrl("pictures/otter.webp"), "pictures/otter.webp");
assert.deepEqual(asked("../oslo-try/pictures/ox.webp"), ["../../oslo-try/pictures/ox.webp"]);
assert.equal(asset.assetUrl("../operation-override/assets/objects/L01-fan.webp"), "../../operation-override/assets/objects/L01-fan.webp");

function harperFile(lesson, id) {
  const base = lesson.harperBase || "../oslo-try/harper/";
  if (String(id).indexOf("letter-") === 0) return base + "the-letter-" + id.slice("letter-".length) + ".mp3";
  return base + id + ".mp3";
}

const media = new Set();
for (const name of fs.readdirSync(dataDir)) {
  if (!name.endsWith(".json") || name === "schema.json" || name === "SAMPLE.json") continue;
  const api = load(name);
  const lesson = api.lesson;
  if (lesson.father && lesson.father.url) media.add(lesson.father.url);
  for (const phon of Object.values(lesson.phonetic || {})) {
    if (phon && phon.url) media.add(phon.url);
  }
  for (const stage of api.STAGES) {
    for (const picture of stage.pictures || []) {
      if (picture.file) media.add(picture.file);
      if (picture.word) media.add(harperFile(lesson, picture.word));
    }
    for (const line of stage.lines || []) {
      for (const part of api.spokenParts(line)) {
        if (part.kind === "harper" && part.id) media.add(harperFile(lesson, part.id));
        if (part.kind === "phonetic" && part.url) media.add(part.url);
      }
      for (const step of api.flatten(line)) {
        const sound = api.soundForStep(step);
        if (sound.kind === "harper" && sound.id) media.add(harperFile(lesson, sound.id));
        if (sound.kind === "phonetic" && sound.url) media.add(sound.url);
      }
    }
  }
}
for (const url of media) {
  const list = asked(url);
  assert.equal(list.length, 1, url);
  const abs = path.resolve(root, list[0]);
  assert.equal(fs.existsSync(abs), true, `${url} -> ${list[0]}`);
}
assert.equal(fs.readFileSync(path.join(dataDir, "L20.json")).equals(fs.readFileSync(path.join(repo, "oo-lessons-try/data/L20.json"))), true);
assert.equal(fs.existsSync(path.join(root, "voice/dad/father-o.mp3")), false);
assert.equal(fs.existsSync(path.join(repo, "oslo-try/voice/dad/father-o.mp3")), true);
assert.equal(fs.existsSync(path.join(root, "harper/hot.mp3")), false);
assert.equal(fs.existsSync(path.join(repo, "oslo-try/harper/hot.mp3")), true);
assert.equal(fs.existsSync(path.join(repo, "oslo-try/sounds/20-short-o.mp3")), true);
assert.equal(fs.existsSync(path.join(repo, "oslo-try/voice/boy/happy-01.mp3")), true);
assert.equal(fs.existsSync(path.join(repo, "oslo-try/voice/drone/upset-01.mp3")), true);
assert.equal(player.includes("bannerTimer = window.setTimeout"), true);
assert.equal(player.includes("1600"), true);
assert.equal(player.includes("speech.whenIdle()"), true);

console.log("logic tests passed");
