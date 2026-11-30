import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const context = { console, window: {} };
context.window = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, "lesson.js"), "utf8"), context);
const Oslo = context.Oslo;

function keysOf(line) {
  return Oslo.flatten(line).map((step) => (step.key === " " ? "space" : step.key)).join(",");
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
assert.equal(Oslo.LISTEN[0].typed, "t ␣ fat ␣ t ␣ at ␣ tat");
assert.equal(Oslo.spokenParts(Oslo.LISTEN[0].line).map((p) => p.text).join(" "),
  "[t] space fat space [t] space at space tat");
assert.equal(Oslo.LISTEN[2].typed, "b ␣ book ␣ w ␣ wood ␣ g ␣ good ␣ look");
assert.equal(Oslo.spokenParts(Oslo.LISTEN[2].line).map((p) => p.text).join(" "),
  "the letter B space book space the letter W space wood space the letter G space good space look");

const shot = Oslo.flatten(practice[3]);
const shAt = shot.findIndex((step) => step.tok.sh);
assert.equal(shot[shAt].key, "s");
assert.equal(Oslo.soundForStep(shot[shAt]).reason, "sh-wait");
assert.equal(Oslo.soundForStep(shot[shAt + 1]).url, "sounds/18-sh.mp3");
assert.equal(Oslo.soundForStep(shot[shAt + 1]).kind, "phonetic");
assert.notEqual(Oslo.soundForStep(shot[shAt]).url, "sounds/08-s.mp3");
assert.notEqual(Oslo.soundForStep(shot[shAt + 1]).url, "sounds/06-h.mp3");

const jot = Oslo.flatten(practice[0]).find((step) => step.tok.w === "jot");
assert.equal(Oslo.soundForStep(jot).kind, "in-word");
assert.equal(Oslo.soundForStep(jot).kind === "phonetic", false);

let state = Oslo.newState(0);
state = Oslo.applyKey(state, "o").state;
assert.equal(state.itemIndex, 1);
assert.equal(state.completed, 1);
state = Oslo.applyKey(state, "x").state;
assert.equal(state.itemIndex, 0);
assert.equal(state.keyIndex, 0);
assert.equal(state.completed, 0);
assert.match(state.message, /Back to the start of Meet the key/);

function typeLine(s, line) {
  for (const step of Oslo.flatten(line)) {
    const wrong = Oslo.applyKey(s, step.key === "o" ? "x" : "o");
    assert.equal(wrong.state.keyIndex, s.keyIndex);
    assert.equal(wrong.state.completed, s.completed);
    assert.equal(wrong.state.itemIndex, s.itemIndex);
    s = Oslo.applyKey(s, step.key).state;
  }
  return s;
}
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

state = Oslo.newState(4);
assert.equal(Oslo.lineHidden(state), true);
state = Oslo.applyKey(state, "x").state;
assert.equal(Oslo.lineHidden(state), false);
assert.equal(state.keyIndex, 0);
assert.equal(state.completed, 0);
assert.equal(state.challenge.mistakeResets, 1);
state = Oslo.applyKey(state, "o").state;
assert.equal(state.keyIndex, 1);
state = Oslo.applyKey(state, "x").state;
assert.equal(state.keyIndex, 0);
assert.equal(state.challenge.mistakeResets, 2);
state = Oslo.applyKey(state, "x").state;
assert.equal(state.challenge.soft, true);
state = Oslo.applyKey(state, "o").state;
assert.equal(state.keyIndex, 1);
state = Oslo.applyKey(state, "x").state;
assert.equal(state.keyIndex, 1);
assert.equal(state.completed, 0);

state = Oslo.newState(2);
assert.deepEqual(Array.from(Oslo.PICTURES_BEGIN, (p) => p.word + " " + p.answer), [
  "ox o", "fish Enter", "otter o", "sun Enter", "octopus o", "cat Enter", "on o", "dog Enter"
]);
assert.equal(Oslo.applyKey(state, " ").state.itemIndex, 0);
assert.match(Oslo.applyKey(state, " ").state.message, /Space is not/);
assert.equal(Oslo.applyKey(state, "Enter").state.itemIndex, 0);
state = Oslo.applyKey(state, "o").state;
assert.equal(state.itemIndex, 1);
assert.equal(Oslo.PICTURES_END.every((p) => p.answer === "Enter"), true);
state = Oslo.newState(3);
assert.match(state.message, /^$/);
state = Oslo.applyKey(state, "o").state;
assert.equal(state.itemIndex, 0);
assert.match(state.message, /Press Enter/);
state = Oslo.applyKey(Oslo.newState(3), "Enter").state;
assert.equal(state.itemIndex, 1);

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const embedded = html.match(/<script id="harper-manifest" type="application\/json">([\s\S]*?)<\/script>/)[1].trim();
const fileJson = fs.readFileSync(path.join(root, "harper/manifest.json"), "utf8").trim();
assert.equal(JSON.stringify(JSON.parse(embedded)), JSON.stringify(JSON.parse(fileJson)));
const manifest = JSON.parse(fileJson);
const needed = fs.readFileSync(path.join(root, "AUDIO-NEEDED.txt"), "utf8");
assert.match(needed, /None are still missing/);
assert.match(needed, /short o \(not jote\)/);
assert.match(manifest.note, /not jote/);
const oldSpace = fs.readFileSync(path.resolve(root, "../phonics-test/harper/harper-space-t1.mp3"));
assert.equal(fs.readFileSync(path.join(root, "harper/space.mp3")).equals(oldSpace), false);
for (const clip of manifest.clips) {
  assert.equal(clip.present, true, clip.file);
  assert.equal(clip.text.length > 0, true);
  const onDisk = path.join(root, "harper", clip.file);
  assert.equal(fs.existsSync(onDisk), true, clip.file);
  assert.equal(fs.statSync(onDisk).size > 500, true, clip.file);
  const expected = clip.file.startsWith("the-letter-")
    ? "phonics-test/practice-lines/items/harper-letter-" + clip.file.slice("the-letter-".length)
    : "phonics-test/practice-lines/items/harper-" + clip.file;
  assert.equal(clip.copiedFrom, expected, clip.file);
  assert.equal(needed.includes(clip.file), true, clip.file);
  assert.equal(needed.includes("text: " + clip.text), true, clip.text);
}
const jotClip = manifest.clips.find((clip) => clip.id === "jot");
assert.match(jotClip.note, /not jote/);
const ids = new Set(manifest.clips.map((clip) => clip.id));
const lines = [
  ...Oslo.STAGES.filter((stage) => stage.lines).flatMap((stage) => stage.lines),
  ...Oslo.LISTEN.map((item) => item.line),
];
for (const line of lines) {
  for (const part of Oslo.spokenParts(line)) {
    if (part.kind === "harper") assert.equal(ids.has(part.id), true, part.id);
    if (part.kind === "phonetic") assert.equal(fs.existsSync(path.join(root, part.url)), true, part.url);
  }
}
for (const picture of [...Oslo.PICTURES_BEGIN, ...Oslo.PICTURES_END]) {
  assert.equal(ids.has(picture.word), true, picture.word);
}
const banned = ["speechSynthesis", "fish.audio", "dolly", "234e60f8", "a79698cbbba6435d86ee335fbd999c41", "operation-override"];
const js = fs.readFileSync(path.join(root, "lesson.js"), "utf8");
for (const word of banned) assert.equal(js.includes(word), false, word);
assert.equal(html.includes("For the O key, use your right ring finger.") || js.includes("For the O key, use your right ring finger."), true);

console.log("logic tests passed");
