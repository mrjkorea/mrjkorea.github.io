import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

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
vm.runInContext(fs.readFileSync(path.join(root, "gate.js"), "utf8"), context);
const OO = context.OO;
const Catalog = context.OOCatalog;
const Gate = context.OOGate;
const seq = Catalog.sequence;

function load(id) {
  return OO.createLesson(OO.compileLesson(JSON.parse(fs.readFileSync(path.join(dataDir, id + ".json"), "utf8"))));
}

function memory() {
  const box = {};
  return {
    getItem: function (key) { return Object.prototype.hasOwnProperty.call(box, key) ? box[key] : null; },
    setItem: function (key, value) { box[key] = String(value); },
    removeItem: function (key) { delete box[key]; }
  };
}

assert.equal(Gate.passwordOk("MRJ43"), true);
assert.equal(Gate.passwordOk(" MRJ43"), true);
assert.equal(Gate.passwordOk("MRJ43 "), true);
assert.equal(Gate.passwordOk("  MRJ43  "), true);
assert.equal(Gate.passwordOk("mrj43"), false);
assert.equal(Gate.passwordOk("Mrj43"), false);
assert.equal(Gate.passwordOk("MRJ 43"), false);
assert.equal(Gate.passwordOk(""), false);
assert.equal(Gate.passwordOk(null), false);

const bad = Gate.login(Gate.blank(), "mrj43");
assert.equal(bad.ok, false);
assert.equal(bad.progress.teacher, false);
const good = Gate.login(Gate.blank(), " MRJ43 ");
assert.equal(good.ok, true);
assert.equal(Gate.isTeacher(good.progress), true);
assert.equal(Gate.isTeacher(Gate.logout(good.progress)), false);

let student = Gate.blank();
assert.equal(Gate.lessonOpen(student, "L01", seq), true);
assert.equal(Gate.lessonOpen(student, "L02", seq), false);
assert.equal(Gate.lessonOpen(student, "R01", seq), false);
assert.equal(Gate.lessonOpen(student, "L05", seq), false);
student = Gate.markFinished(student, "L01");
assert.equal(Gate.lessonOpen(student, "L02", seq), false);
assert.equal(Gate.isChecked(Gate.checkLesson(student, "L01"), "L01"), false);

let teacher = Gate.login(student, "MRJ43").progress;
assert.equal(Gate.lessonOpen(teacher, "L40", seq), true);
assert.equal(Gate.lessonOpen(teacher, "R10", seq), true);
teacher = Gate.checkLesson(teacher, "L01");
assert.equal(Gate.isChecked(teacher, "L01"), true);
student = Gate.logout(teacher);
assert.equal(Gate.lessonOpen(student, "L02", seq), true);
assert.equal(Gate.lessonOpen(student, "L03", seq), false);
assert.equal(Gate.lessonOpen(student, "R01", seq), false);

for (const id of ["L02", "L03", "L04"]) {
  teacher = Gate.login(Gate.markFinished(student, id), "MRJ43").progress;
  teacher = Gate.checkLesson(teacher, id);
  student = Gate.logout(teacher);
}
assert.equal(Gate.lessonOpen(student, "R01", seq), true);
assert.equal(Gate.lessonOpen(student, "L05", seq), false);
teacher = Gate.login(Gate.markFinished(student, "R01"), "MRJ43").progress;
teacher = Gate.checkLesson(teacher, "R01");
student = Gate.logout(teacher);
assert.equal(Gate.lessonOpen(student, "L05", seq), true);
assert.equal(Gate.lessonOpen(student, "L06", seq), false);
assert.equal(Gate.frontId(student, seq), "L05");
assert.equal(Gate.pendingCheckId(student, seq), "");

const api = load("L01");
let state = api.newState(0, { fatherHeard: true });
let progress = Gate.noteReached(Gate.blank(), "L01", 0);
assert.equal(Gate.stageOpen(progress, "L01", 0, false), false);
assert.equal(Gate.stageOpen(progress, "L01", 0, true), true);
assert.equal(Gate.stageOpen(progress, "L01", 1, true), false);
const ahead = Gate.goToStage(progress, api, state, 1);
assert.equal(ahead.state, state);
assert.equal(ahead.state.stageIndex, 0);
progress = Gate.noteReached(progress, "L01", 1);
assert.equal(Gate.stageOpen(progress, "L01", 0, true), true);
assert.equal(Gate.stageOpen(progress, "L01", 1, true), true);
assert.equal(Gate.stageOpen(progress, "L01", 2, true), false);
const back = Gate.goToStage(progress, api, api.newState(1, { fatherHeard: true }), 0);
assert.equal(back.state.stageIndex, 0);
assert.equal(back.state.phase, "play");
assert.equal(Gate.reachedOf(back.progress, "L01"), 1);

const denied = Gate.teacherSkip(progress, api, state);
assert.equal(denied.state, state);
assert.equal(denied.state.stageIndex, 0);

teacher = Gate.login(progress, "MRJ43").progress;
const skipped = Gate.teacherSkip(teacher, api, state);
assert.equal(skipped.state.phase, "play");
assert.equal(skipped.state.stageIndex, 1);
assert.equal(Gate.reachedOf(skipped.progress, "L01"), 1);
assert.equal(Gate.stageOpen(Gate.logout(skipped.progress), "L01", 2, true), false);

const atEnd = api.newState(4, { fatherHeard: true });
const done = Gate.teacherSkip(teacher, api, atEnd);
assert.equal(done.state.phase, "all-clear");
assert.equal(Gate.isFinished(done.progress, "L01"), true);
const stillStudent = Gate.teacherSkip(Gate.logout(teacher), api, atEnd);
assert.equal(stillStudent.state.phase, "play");
assert.equal(stillStudent.state.stageIndex, 4);

const beforeFather = api.startLesson();
const jumped = Gate.goToStage(teacher, api, beforeFather, 3);
assert.equal(jumped.state.phase, "play");
assert.equal(jumped.state.stageIndex, 3);
assert.equal(jumped.state.fatherHeard, true);
const afterJump = Gate.logout(jumped.progress);
assert.equal(Gate.stageOpen(afterJump, "L01", 3, true), true);
assert.equal(Gate.stageOpen(afterJump, "L01", 4, true), false);
const studentJump = Gate.goToStage(Gate.logout(jumped.progress), api, beforeFather, 3);
assert.equal(studentJump.state, beforeFather);

teacher = Gate.markFinished(teacher, "L01");
teacher = Gate.checkLesson(teacher, "L01");
teacher = Gate.markFinished(teacher, "L02");
teacher = Gate.noteReached(teacher, "L02", 4);
teacher = Gate.checkLesson(teacher, "L02");
assert.equal(Gate.isChecked(teacher, "L02"), true);
assert.equal(Gate.lessonOpen(Gate.logout(teacher), "L03", seq), true);
const repeated = Gate.repeatLesson(teacher, "L02");
assert.equal(Gate.isFinished(repeated, "L02"), false);
assert.equal(Gate.isChecked(repeated, "L02"), false);
assert.equal(Gate.reachedOf(repeated, "L02"), -1);
assert.equal(Gate.isFinished(repeated, "L01"), true);
assert.equal(Gate.lessonOpen(Gate.logout(repeated), "L02", seq), true);
assert.equal(Gate.lessonOpen(Gate.logout(repeated), "L03", seq), false);
assert.equal(Gate.lessonOpen(Gate.logout(repeated), "L05", seq), false);
const studentRepeat = Gate.repeatLesson(Gate.logout(teacher), "L01");
assert.equal(Gate.isFinished(studentRepeat, "L01"), true);

const unfinished = Gate.checkLesson(Gate.login(Gate.blank(), "MRJ43").progress, "L09");
assert.equal(Gate.isChecked(unfinished, "L09"), false);

const store = memory();
const session = memory();
Gate.save(store, session, repeated);
const loaded = Gate.load(store, session);
assert.equal(Gate.isTeacher(loaded), true);
assert.equal(Gate.isFinished(loaded, "L01"), true);
assert.equal(Gate.isFinished(loaded, "L02"), false);
assert.equal(Gate.isChecked(loaded, "L02"), false);
assert.equal(session.getItem(Gate.SESSION_KEY), "yes");
assert.equal(JSON.parse(store.getItem(Gate.STORAGE_KEY)).teacher, false);
assert.equal(store.getItem(Gate.STORAGE_KEY).includes("MRJ43"), false);
const poisoned = memory();
poisoned.setItem(Gate.STORAGE_KEY, JSON.stringify({ teacher: true, finished: { L01: true }, checked: { L01: true }, reached: { L01: 4 } }));
const fresh = Gate.load(poisoned, memory());
assert.equal(Gate.isTeacher(fresh), false);
assert.equal(fresh.teacher, false);
assert.equal(Gate.isFinished(fresh, "L01"), true);
assert.equal(Gate.isChecked(fresh, "L01"), true);
assert.equal(Gate.reachedOf(fresh, "L01"), 4);
const signedOut = Gate.logout(loaded);
Gate.save(store, session, signedOut);
assert.equal(session.getItem(Gate.SESSION_KEY), null);
assert.equal(Gate.isTeacher(Gate.load(store, session)), false);
assert.equal(Gate.isFinished(Gate.load(store, session), "L01"), true);
const signedIn = Gate.login(Gate.load(store, session), "MRJ43");
assert.equal(signedIn.ok, true);
Gate.save(store, session, signedIn.progress);
assert.equal(Gate.isTeacher(Gate.load(store, session)), true);
assert.equal(JSON.parse(store.getItem(Gate.STORAGE_KEY)).teacher, false);

const player = fs.readFileSync(path.join(root, "player.js"), "utf8");
const index = fs.readFileSync(path.join(root, "index.js"), "utf8");
assert.equal(player.includes("sessionStorage"), true);
assert.equal(index.includes("sessionStorage"), true);
assert.equal(player.includes("Skip this part"), true);
assert.equal(player.includes("Do this lesson again"), true);
assert.equal(player.includes("I checked this"), true);
assert.equal(index.includes("teacher-check"), true);
assert.equal(index.includes("teacher-again"), true);
assert.equal(player.includes('id="skip-stage"') && player.includes("Gate.isTeacher(progress)"), true);
assert.equal(player.includes("Your teacher will open the next one."), true);

console.log("teacher tests passed");
