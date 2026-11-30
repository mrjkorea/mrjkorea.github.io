import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = path.resolve(root, "..");
const context = { console, window: {} };
context.window = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, "lesson.js"), "utf8"), context);
const Oslo = context.Oslo;

function keysOf(line) {
  return Oslo.flatten(line).map((step) => (step.key === " " ? "space" : step.key)).join(",");
}

function effectTypes(out) {
  return (out.effects || []).map((effect) => effect.type);
}

const meet = Oslo.STAGES[0].lines;
const practice = Oslo.STAGES[1].lines;
const challenge = Oslo.STAGES[4].lines;
const specs = (lines) => Array.from(lines, Oslo.lineSpec);

assert.deepEqual(specs(meet), [
  "o",
  "ooo ␣ o",
  "o ␣ o ␣ o ␣ o",
  "oo ␣ oo ␣ o",
  "o ␣ ␣ o ␣ ooo"
]);
assert.deepEqual(specs(practice), [
  "o ␣ hot ␣ j ␣ jot ␣ d ␣ dot ␣ not ␣ rot",
  "o ␣ not ␣ dot ␣ hot ␣ o ␣ jot ␣ o ␣ nod",
  "hot ␣ not ␣ dot ␣ jot ␣ rot ␣ nod ␣ o",
  "o ␣ shot ␣ o ␣ hot ␣ not ␣ dot ␣ rot",
  "j ␣ jot ␣ d ␣ dot ␣ o ␣ odd ␣ off ␣ on"
]);
assert.equal(keysOf(practice[0]), "o,space,h,o,t,space,j,space,j,o,t,space,d,space,d,o,t,space,n,o,t,space,r,o,t");
assert.equal(Oslo.flatten(practice[0]).length, 25);
assert.equal(Oslo.flatten(practice[1]).length, 25);
assert.equal(Oslo.flatten(practice[2]).length, 25);
assert.equal(Oslo.flatten(practice[3]).length, 24);
assert.equal(Oslo.flatten(practice[4]).length, 24);
assert.deepEqual(specs(challenge), [
  "o ␣ hot ␣ not",
  "hot ␣ dot ␣ jot",
  "o ␣ dot ␣ hot"
]);
assert.equal(Oslo.spokenParts(practice[0]).map((p) => p.text).join(" "),
  "[short o] space hot space the letter J space jot space the letter D space dot space not space rot");

for (const stage of Oslo.STAGES) {
  if (!stage.lines) continue;
  for (const line of stage.lines) {
    const keys = Oslo.spokenItems(line).reduce((sum, item) => sum + item.keys, 0);
    assert.equal(keys, Oslo.flatten(line).length);
    assert.equal(Oslo.spokenItems(line).length, Oslo.spokenParts(line).length);
  }
}

const shot = Oslo.flatten(practice[3]);
const shAt = shot.findIndex((step) => step.tok.sh);
assert.equal(shot[shAt].key, "s");
assert.equal(Oslo.soundForStep(shot[shAt]).reason, "sh-wait");
assert.equal(Oslo.soundForStep(shot[shAt + 1]).url, "sounds/18-sh.mp3");
assert.equal(Oslo.soundForStep(shot[shAt + 1]).kind, "phonetic");
assert.notEqual(Oslo.soundForStep(shot[shAt]).url, "sounds/08-s.mp3");
assert.notEqual(Oslo.soundForStep(shot[shAt + 1]).url, "sounds/06-h.mp3");
const shotLine = practice[3];
assert.equal(Oslo.itemAtKey(shotLine, shAt).item.part.text, "shot");
assert.equal(Oslo.itemAtKey(shotLine, shAt).item.keys, 4);

const jot = Oslo.flatten(practice[0]).find((step) => step.tok.w === "jot");
assert.equal(Oslo.soundForStep(jot).kind, "in-word");
assert.equal(Oslo.soundForStep(jot).kind === "phonetic", false);

let state = Oslo.newState(0);
assert.equal(Oslo.currentSpeech(state).text, "[short o]");
let out = Oslo.applyKey(state, "o");
assert.equal(effectTypes(out).includes("hear-item"), true);
assert.equal(effectTypes(out).includes("hear-line"), false);
state = out.state;
assert.equal(state.itemIndex, 1);
assert.equal(state.completed, 1);
assert.equal(Oslo.currentSpeech(state).text, "[short o]");
out = Oslo.applyKey(state, "o");
assert.equal(effectTypes(out).includes("hear-item"), true);
state = out.state;
assert.equal(state.keyIndex, 1);
assert.equal(Oslo.currentSpeech(state).text, "[short o]");
out = Oslo.applyKey(state, "x");
state = out.state;
assert.equal(state.itemIndex, 0);
assert.equal(state.keyIndex, 0);
assert.equal(state.completed, 0);
assert.equal(Oslo.currentSpeech(state).text, "[short o]");
assert.equal(effectTypes(out).includes("hear-item"), true);
assert.match(state.message, /Back to the start of Meet the key/);

function typeLine(s, line) {
  for (const step of Oslo.flatten(line)) {
    const wrong = Oslo.applyKey(s, step.key === "o" ? "x" : "o");
    assert.equal(wrong.state.keyIndex, s.keyIndex);
    assert.equal(wrong.state.completed, s.completed);
    assert.equal(wrong.state.itemIndex, s.itemIndex);
    assert.equal(effectTypes(wrong).includes("replay-item"), true);
    assert.equal(effectTypes(wrong).includes("hear-line"), false);
    assert.equal(effectTypes(wrong).includes("replay-line"), false);
    assert.equal(Oslo.currentSpeech(wrong.state).text, Oslo.currentSpeech(s).text);
    s = Oslo.applyKey(s, step.key).state;
  }
  return s;
}

state = Oslo.newState(1);
assert.equal(Oslo.currentSpeech(state).text, "[short o]");
out = Oslo.applyKey(state, "o");
assert.equal(effectTypes(out).includes("hear-item"), true);
state = out.state;
assert.equal(Oslo.currentSpeech(state).text, "space");
out = Oslo.applyKey(state, " ");
assert.equal(out.effects.some((effect) => effect.type === "key-sound"), false);
assert.equal(effectTypes(out).includes("hear-item"), true);
assert.equal(Oslo.soundForStep(Oslo.flatten(practice[0])[1]).reason, "space-once");
state = out.state;
assert.equal(Oslo.currentSpeech(state).text, "hot");
assert.equal(Oslo.currentSpeech(state).id, "hot");
out = Oslo.applyKey(state, "h");
assert.equal(effectTypes(out).includes("hear-item"), false);
state = out.state;
assert.equal(Oslo.currentSpeech(state).text, "hot");
out = Oslo.applyKey(state, "o");
assert.equal(effectTypes(out).includes("hear-item"), false);
state = out.state;
out = Oslo.applyKey(state, "t");
assert.equal(effectTypes(out).includes("hear-item"), true);
state = out.state;
assert.equal(Oslo.currentSpeech(state).text, "space");
out = Oslo.applyKey(state, "x");
assert.equal(out.state.keyIndex, state.keyIndex);
assert.equal(Oslo.currentSpeech(out.state).text, "space");
assert.equal(effectTypes(out).includes("replay-item"), true);

state = Oslo.newState(1);
const before = state.completed;
state = Oslo.applyKey(state, "x").state;
assert.equal(state.completed, before);
assert.equal(state.keyIndex, 0);
assert.equal(state.itemIndex, 0);
for (const line of practice) state = typeLine(state, line);
assert.equal(state.phase, "stage-clear");
assert.equal(state.completed, 5);
assert.equal(Oslo.progressOf(state), 1);
assert.equal(Oslo.currentSpeech(state), null);

state = Oslo.newState(4);
assert.equal(Oslo.lineHidden(state), true);
assert.equal(Oslo.currentSpeech(state).text, "[short o]");
out = Oslo.applyKey(state, "x");
state = out.state;
assert.equal(Oslo.lineHidden(state), false);
assert.equal(state.keyIndex, 0);
assert.equal(state.completed, 0);
assert.equal(state.challenge.mistakeResets, 1);
assert.equal(Oslo.currentSpeech(state).text, "[short o]");
assert.equal(effectTypes(out).filter((type) => type === "replay-item").length, 1);
assert.equal(effectTypes(out).includes("replay-line"), false);
state = Oslo.applyKey(state, "o").state;
assert.equal(state.keyIndex, 1);
assert.equal(Oslo.currentSpeech(state).text, "space");
state = Oslo.applyKey(state, "x").state;
assert.equal(state.keyIndex, 0);
assert.equal(state.challenge.mistakeResets, 2);
assert.equal(Oslo.currentSpeech(state).text, "[short o]");
state = Oslo.applyKey(state, "x").state;
assert.equal(state.challenge.soft, true);
state = Oslo.applyKey(state, "o").state;
assert.equal(state.keyIndex, 1);
state = Oslo.applyKey(state, "x").state;
assert.equal(state.keyIndex, 1);
assert.equal(state.completed, 0);
assert.equal(Oslo.currentSpeech(state).text, "space");

state = Oslo.newState(2);
assert.equal(Oslo.currentSpeech(state).text, "ox");
assert.deepEqual(Array.from(Oslo.PICTURES_BEGIN, (p) => p.word + " " + p.answer), [
  "ox o", "fish Enter", "otter o", "sun Enter", "octopus o", "cat Enter", "on o", "dog Enter"
]);
assert.equal(Oslo.applyKey(state, " ").state.itemIndex, 0);
assert.match(Oslo.applyKey(state, " ").state.message, /Space is not/);
assert.equal(Oslo.applyKey(state, "Enter").state.itemIndex, 0);
out = Oslo.applyKey(state, "o");
assert.equal(effectTypes(out).includes("hear-item"), true);
state = out.state;
assert.equal(state.itemIndex, 1);
assert.equal(Oslo.currentSpeech(state).text, "fish");
assert.deepEqual(Array.from(Oslo.PICTURES_MIDDLE, (p) => p.word + " " + p.answer), [
  "dog o", "fish Enter", "rock o", "sun Enter", "sock o", "cat Enter", "pot o", "hat Enter"
]);
state = Oslo.newState(3);
assert.equal(Oslo.currentSpeech(state).text, "dog");
assert.match(Oslo.FATHER_LINE, /For the O key, use your right ring finger\./);
out = Oslo.applyKey(state, "o");
assert.equal(out.state.itemIndex, 1);
assert.equal(Oslo.currentSpeech(out.state).text, "fish");
assert.equal(Oslo.applyKey(out.state, "o").state.itemIndex, 1);
assert.match(Oslo.applyKey(out.state, "o").state.message, /Press Enter/);
state = Oslo.applyKey(out.state, "Enter").state;
assert.equal(state.itemIndex, 2);
assert.equal(Oslo.currentSpeech(state).text, "rock");

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const embedded = html.match(/<script id="harper-manifest" type="application\/json">([\s\S]*?)<\/script>/)[1].trim();
const fileJson = fs.readFileSync(path.join(root, "harper/manifest.json"), "utf8").trim();
assert.equal(JSON.stringify(JSON.parse(embedded)), JSON.stringify(JSON.parse(fileJson)));
const manifest = JSON.parse(fileJson);
const needed = fs.readFileSync(path.join(root, "AUDIO-NEEDED.txt"), "utf8");
assert.match(needed, /None are still missing/);
assert.match(needed, /short o \(not jote\)/);
assert.match(needed, /one item at a time/);
assert.match(manifest.note, /not jote/);
const keptSpace = fs.readFileSync(path.resolve(repo, "phonics-test/practice-lines/items/harper-space.mp3"));
assert.equal(fs.readFileSync(path.join(root, "harper/space.mp3")).equals(keptSpace), true);
const removedHarper = [
  "the-letter-b.mp3", "the-letter-w.mp3", "the-letter-g.mp3",
  "book.mp3", "wood.mp3", "good.mp3", "look.mp3", "at.mp3", "fat.mp3", "tat.mp3"
];
for (const name of removedHarper) {
  assert.equal(fs.existsSync(path.join(root, "harper", name)), false, name);
  assert.equal(manifest.clips.some((clip) => clip.file === name), false, name);
}
for (const clip of manifest.clips) {
  assert.equal(clip.present, true, clip.file);
  assert.equal(clip.text.length > 0, true);
  const onDisk = path.join(root, "harper", clip.file);
  assert.equal(fs.existsSync(onDisk), true, clip.file);
  assert.equal(fs.statSync(onDisk).size > 500, true, clip.file);
  if (clip.copiedFrom.startsWith("t93/")) {
    assert.equal(clip.copiedFrom, "t93/harper/" + clip.file, clip.file);
  } else {
    const expected = clip.file.startsWith("the-letter-")
      ? "phonics-test/practice-lines/items/harper-letter-" + clip.file.slice("the-letter-".length)
      : "phonics-test/practice-lines/items/harper-" + clip.file;
    assert.equal(clip.copiedFrom, expected, clip.file);
  }
  assert.equal(needed.includes(clip.file), true, clip.file);
  assert.equal(needed.includes("text: " + clip.text), true, clip.text);
}
const jotClip = manifest.clips.find((clip) => clip.id === "jot");
assert.match(jotClip.note, /not jote/);
const ids = new Set(manifest.clips.map((clip) => clip.id));
for (const stage of Oslo.STAGES) {
  if (!stage.lines) continue;
  for (const line of stage.lines) {
    for (const part of Oslo.spokenParts(line)) {
      if (part.kind === "harper") assert.equal(ids.has(part.id), true, part.id);
      if (part.kind === "phonetic") assert.equal(fs.existsSync(path.join(root, part.url)), true, part.url);
    }
  }
}
for (const picture of [...Oslo.PICTURES_BEGIN, ...Oslo.PICTURES_MIDDLE]) {
  assert.equal(ids.has(picture.word), true, picture.word);
}
const banned = ["speechSynthesis", "fish.audio", "dolly", "234e60f8", "a79698cbbba6435d86ee335fbd999c41", "operation-override", "hear-line", "replay-line", "data-listen"];
const js = fs.readFileSync(path.join(root, "lesson.js"), "utf8");
for (const word of banned) assert.equal(js.includes(word), false, word);
assert.equal(html.includes("For the O key, use your right ring finger.") || js.includes("For the O key, use your right ring finger."), true);
assert.equal(html.includes("Hear three practice lines"), false);
assert.equal(html.includes("data-listen"), false);
assert.equal(fs.existsSync(path.join(root, "stages/L20-oslo.webp")), true);
assert.equal(fs.existsSync(path.join(root, "stages/L20-oslo-loop.mp4")), true);
for (const name of [
  "boy-stage-idle.webp", "boy-stage-type.webp", "boy-stage-happy.webp", "boy-stage-lose.webp", "boy-stage-win.webp", "boy-stage-talk.webp",
  "drone-stage-hover.webp", "drone-stage-angry.webp", "drone-stage-hurt.webp", "drone-stage-talk.webp",
  "dad-stage-explain.webp", "dad-stage-talk.webp", "dad-stage-idle.webp"
]) {
  assert.equal(fs.existsSync(path.join(root, "sprites", name)), true, name);
}
assert.equal(js.includes("dad-stage-") || js.includes("\"dad\""), true);
assert.equal(js.includes("sprites/\" + who + \"-stage-"), true);
assert.equal(js.includes("stages/L20-oslo-loop.mp4"), true);
assert.equal(js.includes("sprites/\" + who + \"-stage-"), true);

const phonics = fs.readFileSync(path.join(repo, "phonics-test/index.html"), "utf8");
for (const gone of ["Whole line", "tries-b-wh", "Few tests for Jay", "practice-A", "practice-B", "practice-C", "What I could not find", "b and wh", "combos/", "dolly/"]) {
  assert.equal(phonics.includes(gone), false, gone);
}
for (const kept of [
  "sounds/03-t.mp3",
  "sounds/20-short-o.mp3",
  "harper-space.mp3",
  "harper-fat.mp3",
  "harper-at.mp3",
  "harper-tat.mp3",
  "harper-hot.mp3",
  "harper-letter-j.mp3",
  "harper-jot.mp3",
  "harper-letter-d.mp3",
  "harper-dot.mp3",
  "harper-not.mp3",
  "harper-rot.mp3",
  "harper-letter-b.mp3",
  "harper-book.mp3",
  "harper-letter-w.mp3",
  "harper-wood.mp3",
  "harper-letter-g.mp3",
  "harper-good.mp3",
  "harper-look.mp3",
  "CC BY-NC"
]) {
  assert.equal(phonics.includes(kept), true, kept);
}
assert.equal(fs.existsSync(path.join(repo, "phonics-test/tries-b-wh")), false);
assert.equal(fs.existsSync(path.join(repo, "phonics-test/combos")), false);
assert.equal(fs.existsSync(path.join(repo, "phonics-test/dolly")), false);
assert.equal(fs.existsSync(path.join(repo, "phonics-test/harper")), false);
for (const name of ["practice-A-lesson03-taiwan.mp3", "practice-B-lesson20-oslo.mp3", "practice-C-lesson35-cook-islands.mp3"]) {
  assert.equal(fs.existsSync(path.join(repo, "phonics-test/practice-lines", name)), false, name);
}

assert.equal(Oslo.startLesson().phase, "gate");
assert.equal(Oslo.keyboardVisible(Oslo.startLesson()), false);
assert.equal(Oslo.canReplay(Oslo.startLesson()), false);
assert.equal(Oslo.continueLesson(Oslo.startLesson()).state.phase, "gate");
assert.equal(Oslo.currentSpeech(Oslo.startLesson()), null);
assert.equal(js.includes("state = startLesson()"), true);
assert.equal(js.includes("space-once"), true);
assert.equal(js.includes("voice/dad/father-o.mp3"), true);
assert.equal(js.includes("Start the lesson"), true);
assert.equal(js.includes("Pictures middle"), true);
assert.equal(js.includes("Short o does not end these words"), false);
assert.equal(js.includes("hot, pot, and dot are not used"), false);
for (const file of [
  "voice/dad/father-o.mp3", "sfx/win.mp3", "sfx/blip.mp3", "sfx/click.mp3", "sfx/step.mp3", "sfx/right.mp3", "sfx/wrong.mp3",
  "pictures/rock.webp", "pictures/sock.webp", "pictures/pot.webp"
]) {
  assert.equal(fs.existsSync(path.join(root, file)), true, file);
}
for (let i = 1; i <= 10; i += 1) {
  const n = String(i).padStart(2, "0");
  assert.equal(fs.existsSync(path.join(root, "voice/drone/tease-" + n + ".mp3")), true, n);
  assert.equal(fs.existsSync(path.join(root, "voice/drone/upset-" + n + ".mp3")), true, n);
}
for (let i = 1; i <= 5; i += 1) {
  assert.equal(fs.existsSync(path.join(root, "voice/boy/happy-0" + i + ".mp3")), true, "happy-" + i);
}
const father = Oslo.beginLesson(Oslo.startLesson());
assert.equal(father.state.phase, "father");
assert.equal(Oslo.keyboardVisible(father.state), true);
assert.equal(father.effects.some((effect) => effect.type === "father-line" && effect.url === "voice/dad/father-o.mp3"), true);
const opened = Oslo.continueLesson(father.state);
assert.equal(opened.state.phase, "play");
assert.equal(Oslo.stageOf(opened.state).id, "meet");
assert.equal(opened.state.fatherHeard, true);
assert.equal(Oslo.canReplay(opened.state), true);
assert.equal(opened.effects.some((effect) => effect.type === "hear-item"), true);
assert.equal(Oslo.keyboardVisible(opened.state), false);
assert.equal(Oslo.boyAtDrone(opened.state), false);

let keys = Oslo.newState(0);
assert.equal(Oslo.keyboardVisible(keys), false);
let missed = Oslo.applyKey(keys, "x");
assert.equal(missed.state.showKeyboard, true);
assert.equal(Oslo.keyboardVisible(missed.state), true);
assert.equal(Oslo.keyboardVisible(Oslo.applyKey(missed.state, "o").state), false);
keys = Oslo.newState(1);
missed = Oslo.applyKey(keys, "x");
assert.equal(Oslo.keyboardVisible(missed.state), true);
assert.equal(Oslo.keyboardVisible(Oslo.applyKey(missed.state, "o").state), false);
assert.equal(Oslo.keyboardVisible(Oslo.applyKey(Oslo.newState(2), "x").state), false);
keys = Oslo.newState(4);
assert.equal(Oslo.lineHidden(keys), true);
assert.equal(Oslo.keyboardVisible(keys), false);
missed = Oslo.applyKey(keys, "x");
assert.equal(Oslo.lineHidden(missed.state), false);
assert.equal(Oslo.keyboardVisible(missed.state), true);

let duo = Object.assign({}, Oslo.newState(0), { itemIndex: 4, keyIndex: 1 });
assert.equal(Oslo.currentSpeech(duo).text, "space");
const firstGap = Oslo.applyKey(duo, " ");
assert.equal(firstGap.effects.some((effect) => effect.type === "key-sound"), false);
assert.equal(firstGap.effects.some((effect) => effect.type === "hear-item"), true);
assert.equal(Oslo.currentSpeech(firstGap.state).text, "space");
const secondGap = Oslo.applyKey(firstGap.state, " ");
assert.equal(secondGap.effects.some((effect) => effect.type === "key-sound"), false);
assert.equal(Oslo.currentSpeech(secondGap.state).text, "[short o]");

function playStage(s) {
  const stage = Oslo.stageOf(s);
  let guard = 0;
  while (s.phase === "play" && guard < 500) {
    if (stage.kind === "type") {
      const step = Oslo.flatten(stage.lines[s.itemIndex])[s.keyIndex];
      const typed = Oslo.applyKey(s, step.key);
      if (step.key === " ") assert.equal(typed.effects.some((effect) => effect.type === "key-sound"), false);
      s = typed.state;
    } else {
      s = Oslo.applyKey(s, stage.pictures[s.itemIndex].answer).state;
    }
    guard += 1;
  }
  assert.equal(s.phase, "stage-clear");
  return s;
}

const firstLine = Oslo.applyKey(Oslo.newState(0), "o");
assert.equal(firstLine.effects.some((effect) => effect.type === "boy-happy" && effect.url === "voice/boy/happy-01.mp3"), true);
assert.equal(firstLine.effects.some((effect) => effect.type === "drone-tease"), false);
assert.equal(Oslo.boyAtDrone(firstLine.state), false);
const teased = Oslo.applyKey(Oslo.newState(1), "x");
assert.equal(teased.effects.some((effect) => effect.type === "drone-tease" && effect.url === "voice/drone/tease-01.mp3"), true);
assert.equal(teased.effects.some((effect) => effect.type === "boy-happy"), false);
const teasedAgain = Oslo.applyKey(teased.state, "x");
assert.equal(teasedAgain.effects.some((effect) => effect.url === "voice/drone/tease-02.mp3"), true);
let meetDone = Oslo.newState(0);
let meetLast = null;
for (const line of Oslo.STAGES[0].lines) {
  for (const step of Oslo.flatten(line)) meetLast = Oslo.applyKey(meetDone, step.key), meetDone = meetLast.state;
}
assert.equal(meetDone.phase, "stage-clear");
assert.equal(Oslo.progressOf(meetDone), 1);
assert.equal(Oslo.boyAtDrone(meetDone), true);
assert.equal(meetLast.effects.some((effect) => effect.type === "boy-happy"), true);
assert.equal(meetLast.effects.some((effect) => effect.type === "drone-upset"), true);
assert.equal(meetLast.effects.some((effect) => effect.type === "stage-sting" && effect.url === "sfx/win.mp3"), true);

let lesson = Oslo.beginLesson(Oslo.startLesson()).state;
const seen = ["father"];
lesson = Oslo.continueLesson(lesson).state;
seen.push(Oslo.stageOf(lesson).id);
while (lesson.phase !== "all-clear") {
  lesson = playStage(lesson);
  assert.equal(Oslo.boyAtDrone(lesson), true);
  assert.equal(Oslo.progressOf(lesson), 1);
  seen.push(Oslo.stageOf(lesson).id + "-clear");
  lesson = Oslo.continueLesson(lesson).state;
  if (lesson.phase !== "all-clear") assert.equal(Oslo.boyAtDrone(lesson), false);
  seen.push(lesson.phase === "all-clear" ? "done" : Oslo.stageOf(lesson).id);
}
assert.deepEqual(seen, [
  "father", "meet", "meet-clear", "practice", "practice-clear",
  "begin", "begin-clear", "middle", "middle-clear", "challenge", "challenge-clear", "done"
]);

console.log("logic tests passed");
