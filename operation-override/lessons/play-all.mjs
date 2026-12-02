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
const splits = [];
const progress = Gate.blank();
assertStudent(Gate.isTeacher(progress) === false);

function lessonApi(id) {
  const local = path.join(root, "data", id + ".json");
  const file = fs.existsSync(local) ? local : path.join(root, "../../oo-lessons-try/data", id + ".json");
  return OO.createLesson(OO.compileLesson(JSON.parse(fs.readFileSync(file, "utf8"))));
}

for (const id of Catalog.sequence) {
  const api = lessonApi(id);
  for (const stage of api.STAGES) {
    if (stage.kind !== "type") continue;
    for (const line of stage.lines || []) {
      const spec = api.lineSpec(line);
      if (/\bq u\b/.test(spec)) splits.push(id + " " + spec);
    }
  }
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

const l32 = lessonApi("L32");
const quMeet = l32.STAGES[0].lines[0];
const quPractice = l32.STAGES[1].lines[0];
const meetItems = l32.spokenItems(quMeet);
const practiceItems = l32.spokenItems(quPractice);
if (l32.lineSpec(quMeet) !== "qu") issues += 1;
if (meetItems.length !== 1) issues += 1;
if (!meetItems[0] || meetItems[0].keys !== 2 || meetItems[0].part.text !== "the letter Q") issues += 1;
if (l32.flatten(quMeet).map((step) => step.key).join(",") !== "q,u") issues += 1;
if (!l32.lineSpec(quPractice).startsWith("qu ")) issues += 1;
if (!practiceItems[0] || practiceItems[0].keys !== 2 || practiceItems[0].part.text !== "the letter Q") issues += 1;
const r08 = lessonApi("R08");
const r08qu = r08.STAGES[0].lines[0];
const r08item = r08.spokenItems(r08qu).find((item) => item.part.text === "the letter Q");
const r08spec = r08.lineSpec(r08qu);
if (!r08item || r08item.keys !== 2 || r08item.part.text !== "the letter Q") issues += 1;
if (!r08spec.includes("qu") || r08spec.includes("q u")) issues += 1;

const review = lessonApi("R05");
let film = review.beginLesson(review.startLesson());
film = review.advanceFilm(film.state);
film = review.advanceFilm(film.state);
film = review.advanceFilm(film.state);
let reviewState = film.state;
const reviewSeen = ["inside"];
let filmGuard = 0;
while (reviewState.phase !== "all-clear" && filmGuard++ < 40) {
  if (reviewState.phase === "play") {
    reviewState = playStage(review, reviewState);
    reviewSeen.push(review.stageOf(reviewState).id + "-clear");
  }
  const step = reviewState.phase === "film" ? review.advanceFilm(reviewState) : review.continueLesson(reviewState);
  reviewState = step.state;
  if (reviewState.phase === "film") reviewSeen.push(reviewState.beat);
  else if (reviewState.phase === "play") reviewSeen.push(review.stageOf(reviewState).id);
  else reviewSeen.push("done");
}
const filmExpected = [
  "inside", "meet-clear", "practice", "practice-clear", "begin", "begin-clear",
  "middle", "middle-clear", "challenge", "challenge-clear", "explode", "pop", "rebuild", "done"
];
console.log("film R05 " + reviewSeen.join(" "));
if (reviewSeen.join(" ") !== filmExpected.join(" ")) issues += 1;

issues += splits.length;
if (splits.length === 0) console.log("no SPLIT q u");
else splits.forEach((line) => console.log("SPLIT q u " + line));

console.log("finish " + finished + "/50 issues " + issues);
if (finished !== 50 || issues !== 0 || splits.length !== 0) process.exit(1);
