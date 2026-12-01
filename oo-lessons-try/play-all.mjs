/* Play all 50 lessons as a student, in stage order.
   This does not enter teacher mode and does not use the teacher password.
   A student who plays each part in order can finish every lesson.
   Run from this folder: node play-all.mjs
*/
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const context = { console, window: {}, globalThis: {} };
context.window = context;
context.globalThis = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, "catalog.js"), "utf8"), context);
vm.runInContext(fs.readFileSync(path.join(root, "engine.js"), "utf8"), context);
vm.runInContext(fs.readFileSync(path.join(root, "gate.js"), "utf8"), context);
const OO = context.OO;
const Catalog = context.OOCatalog;
const Gate = context.OOGate;

function playStage(api, s) {
  const stage = api.stageOf(s);
  let guard = 0;
  while (s.phase === "play" && guard < 800) {
    if (stage.kind === "type") s = api.applyKey(s, api.flatten(stage.lines[s.itemIndex])[s.keyIndex].key).state;
    else {
      const answer = stage.pictures[s.itemIndex].answer;
      const key = answer === "Enter" ? "Enter" : answer.charAt(s.keyIndex || 0);
      s = api.applyKey(s, key).state;
    }
    guard += 1;
  }
  return s;
}

let finished = 0;
let issues = 0;
const progress = Gate.blank();
assertStudent(Gate.isTeacher(progress) === false);

for (const id of Catalog.sequence) {
  const api = OO.createLesson(OO.compileLesson(JSON.parse(fs.readFileSync(path.join(root, "data", id + ".json"), "utf8"))));
  let state = api.beginLesson(api.startLesson()).state;
  if (state.phase === "father") state = api.continueLesson(state).state;
  let prog = progress;
  let guard = 0;
  while (state.phase !== "all-clear") {
    if (guard++ > 40) {
      issues += 1;
      break;
    }
    if (state.phase === "play") {
      prog = Gate.noteReached(prog, id, state.stageIndex);
      const ahead = state.stageIndex + 1;
      if (ahead < api.STAGES.length && Gate.stageOpen(prog, id, ahead, !!state.fatherHeard)) issues += 1;
      const at = state.stageIndex;
      state = playStage(api, state);
      if (state.phase !== "stage-clear" || state.stageIndex !== at) issues += 1;
    } else if (state.phase === "stage-clear") {
      state = api.continueLesson(state).state;
      if (state.phase === "play") prog = Gate.noteReached(prog, id, state.stageIndex);
    } else if (state.phase === "film") {
      state = api.advanceFilm(state).state;
      if (state.phase === "play") prog = Gate.noteReached(prog, id, state.stageIndex);
    } else {
      issues += 1;
      break;
    }
  }
  if (state.phase === "all-clear") finished += 1;
  else issues += 1;
}

function assertStudent(ok) {
  if (!ok) issues += 1;
}

console.log("finish " + finished + "/50 issues " + issues);
if (finished !== 50 || issues !== 0) process.exit(1);
