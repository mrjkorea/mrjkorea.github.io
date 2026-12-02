import assert from "node:assert/strict";
import { createTeacher, install, SEQUENCE } from "../teacher.js";

function memory() {
  const box = {};
  return {
    getItem: function (key) { return Object.prototype.hasOwnProperty.call(box, key) ? box[key] : null; },
    setItem: function (key, value) { box[key] = String(value); },
    removeItem: function (key) { delete box[key]; }
  };
}

function teacher(extra) {
  return createTeacher(Object.assign({
    localStorage: memory(),
    sessionStorage: memory(),
    fetch: null
  }, extra || {}));
}

const fresh = teacher();
assert.equal(fresh.STORAGE_KEY, "oo-game-try-progress-v1");
assert.equal(fresh.SESSION_KEY, "oo-game-try-teacher-v1");
assert.equal(fresh.source, "oo-game-try-teacher");
assert.notEqual(fresh.source, "shell-stub");
assert.equal(fresh.sequence.length, 50);
assert.deepEqual(fresh.sequence.slice(0, 5), ["L01", "L02", "L03", "L04", "R01"]);
assert.equal(fresh.sequence[9], "R02");
assert.equal(fresh.sequence.at(-1), "R10");
assert.deepEqual(SEQUENCE.slice(0, 5), fresh.sequence.slice(0, 5));
assert.equal(fresh.text("teacher.skip"), "Skip this part");
assert.equal(fresh.text("teacher.goto"), "Go to");
assert.equal(fresh.text("teacher.again"), "Do again");
assert.equal(fresh.text("teacher.check"), "Check");
assert.equal(fresh.text("teacher.off"), "Teacher off");

assert.equal(fresh.open("mrj43"), false);
assert.equal(fresh.isOn(), false);
assert.equal(fresh.open("Mrj43"), false);
assert.equal(fresh.open("MRJ 43"), false);
assert.equal(fresh.open(""), false);
assert.equal(fresh.open(), false);
assert.equal(fresh.open(undefined), false);
assert.equal(fresh.open(null), false);
assert.equal(fresh.isOn(), false);
assert.equal(fresh.canOpen("L02"), false);

assert.equal(fresh.open(" MRJ43 "), true);
assert.equal(fresh.isOn(), true);
assert.equal(fresh.canOpen("L40"), true);
assert.equal(fresh.openForStudent("L40"), false);
assert.equal(fresh.openForStudent("L01"), true);
assert.equal(fresh.open(" MRJ43 "), true);
fresh.off();
assert.equal(fresh.isOn(), false);
assert.equal(fresh.open("MRJ43\n"), true);
fresh.off();

assert.equal(fresh.canOpen("opening"), true);
assert.equal(fresh.canOpen("L01"), true);
assert.equal(fresh.canOpen("01-france"), true);
assert.equal(fresh.canOpen("L1"), true);
assert.equal(fresh.canOpen("L02"), false);
assert.equal(fresh.canOpen("R01"), false);
assert.equal(fresh.canOpen("ending"), false);
assert.equal(fresh.canOpen("nope"), false);
assert.equal(fresh.markFinished("L02"), false);
assert.equal(fresh.markFinished("L01"), true);
assert.equal(fresh.isFinished("france"), true);
assert.equal(fresh.markChecked("L01"), false);
assert.equal(fresh.isChecked("L01"), false);
assert.equal(fresh.lock, false);
assert.equal(fresh.canOpen("L02"), true);
assert.equal(fresh.canOpen("L03"), false);

assert.equal(fresh.open("wrong"), false);
assert.equal(fresh.isOn(), false);
assert.equal(fresh.markChecked("L01"), false);

assert.equal(fresh.open("MRJ43"), true);
assert.equal(fresh.markChecked("L09"), true);
assert.equal(fresh.isFinished("L09"), true);
assert.equal(fresh.isChecked("L09"), true);
assert.equal(fresh.markChecked("L01"), true);
assert.equal(fresh.isChecked("L01"), true);
fresh.off();
assert.equal(fresh.isOn(), false);
assert.equal(fresh.canOpen("L02"), true);
assert.equal(fresh.canOpen("L03"), false);
assert.equal(fresh.canOpen("L10"), false);
assert.equal(fresh.canOpen("R01"), false);
assert.equal(fresh.nextId("L01"), "L02");
assert.equal(fresh.nextId("L04"), "R01");
assert.equal(fresh.nextId("R01"), "L05");
assert.equal(fresh.nextId("R10"), "ending");

const chain = teacher();
chain.open("MRJ43");
for (const id of ["L01", "L02", "L03", "L04"]) {
  assert.equal(chain.markFinished(id), true);
  assert.equal(chain.markChecked(id), true);
}
chain.off();
assert.equal(chain.canOpen("R01"), true);
assert.equal(chain.canOpen("L05"), false);
chain.open("MRJ43");
chain.markFinished("R01");
chain.markChecked("R01");
chain.off();
assert.equal(chain.canOpen("L05"), true);
assert.equal(chain.canOpen("L06"), false);

const again = teacher();
again.open("MRJ43");
for (const id of ["L01", "L02", "L03"]) {
  again.markFinished(id);
  again.markChecked(id);
}
assert.equal(again.doAgain("nope"), false);
again.off();
assert.equal(again.doAgain("L02"), false);
assert.equal(again.isFinished("L02"), true);
again.open("MRJ43");
assert.equal(again.setCursor("L03", "flight"), true);
assert.equal(again.doAgain("L02"), true);
assert.equal(again.current().id, "L02");
assert.equal(again.current().part, "flight");
assert.equal(again.isFinished("L02"), false);
assert.equal(again.isChecked("L02"), false);
assert.equal(again.isFinished("L01"), true);
assert.equal(again.isChecked("L01"), true);
assert.equal(again.isFinished("L03"), true);
assert.equal(again.isChecked("L03"), true);
again.off();
assert.equal(again.canOpen("L02"), true);
assert.equal(again.canOpen("L03"), false);
assert.equal(again.canOpen("L04"), false);
assert.equal(again.canOpen("R01"), false);
again.open("MRJ43");
again.markFinished("L02");
again.markChecked("L02");
again.off();
assert.equal(again.canOpen("L03"), true);
assert.equal(again.canOpen("L04"), true);

const parts = teacher();
assert.equal(parts.partOpen("L01", "flight"), true);
assert.equal(parts.partOpen("L01", "arrival"), false);
assert.equal(parts.completePart("L01", "history").ok, false);
const step = parts.completePart("L01", "flight");
assert.equal(step.ok, true);
assert.equal(step.part, "arrival");
assert.equal(step.finished, false);
assert.equal(parts.partOpen("L01", "arrival"), true);
assert.equal(parts.partOpen("L01", "greeting"), false);
assert.equal(parts.skip("L01"), false);
assert.equal(parts.current().part, "arrival");
assert.equal(parts.goTo("L20", "meet"), false);
assert.equal(parts.current().id, "L01");
parts.open("MRJ43");
assert.equal(parts.skip("L01"), true);
assert.equal(parts.current().part, "greeting");
assert.equal(parts.goTo("L20", "meet"), true);
assert.equal(parts.current().id, "L20");
assert.equal(parts.current().part, "meet");
parts.off();
assert.equal(parts.current().id, "L01");
assert.equal(parts.canOpen("L20"), false);
assert.equal(parts.canOpen("L02"), false);

const last = teacher();
last.open("MRJ43");
assert.equal(last.goTo("L01", "key-won"), true);
assert.equal(last.isFinished("L01"), false);
assert.equal(last.skip("L01"), true);
assert.equal(last.isFinished("L01"), true);
assert.equal(last.skip("L01"), false);
assert.equal(last.markChecked("L01"), true);
last.off();
assert.equal(last.canOpen("L02"), true);

const store = memory();
const session = memory();
const first = createTeacher({ localStorage: store, sessionStorage: session, fetch: null });
assert.equal(first.open("mrj43"), false);
assert.equal(session.getItem(first.SESSION_KEY), null);
assert.equal(first.open("  MRJ43  "), true);
first.markFinished("L01");
first.markChecked("L01");
const disk = JSON.parse(store.getItem("oo-game-try-progress-v1"));
assert.equal(disk.version, 1);
assert.equal(disk.teacher, undefined);
assert.equal(disk.reached, undefined);
assert.equal(disk.partReached.L01, 10);
assert.equal(disk.cursor.id, "L01");
assert.deepEqual(disk.doneIds, ["L01"]);
assert.equal(JSON.stringify(disk).includes("MRJ43"), false);
assert.equal(session.getItem("oo-game-try-teacher-v1"), "yes");
const reloaded = createTeacher({ localStorage: store, sessionStorage: session, fetch: null });
assert.equal(reloaded.isOn(), true);
assert.equal(reloaded.isChecked("L01"), true);
const closedTab = createTeacher({ localStorage: store, sessionStorage: memory(), fetch: null });
assert.equal(closedTab.isOn(), false);
assert.equal(closedTab.isChecked("L01"), true);
assert.equal(closedTab.canOpen("L02"), true);
assert.equal(closedTab.canOpen("L03"), false);
assert.equal(closedTab.open("mrj43"), false);
assert.equal(closedTab.isOn(), false);
first.off();
assert.equal(session.getItem("oo-game-try-teacher-v1"), null);
const afterOff = createTeacher({ localStorage: store, sessionStorage: session, fetch: null });
assert.equal(afterOff.isOn(), false);
assert.equal(afterOff.isFinished("L01"), true);

const poisoned = memory();
poisoned.setItem("oo-game-try-progress-v1", JSON.stringify({
  teacher: true,
  finished: { L01: true },
  checked: { L01: true },
  reached: { L01: 4 }
}));
const ignored = createTeacher({ localStorage: poisoned, sessionStorage: memory(), fetch: null });
assert.equal(ignored.isOn(), false);
assert.equal(ignored.isFinished("L01"), true);
assert.equal(ignored.isChecked("L01"), true);
assert.equal(ignored.canOpen("L02"), true);
assert.equal(JSON.parse(poisoned.getItem("oo-game-try-progress-v1")).teacher, true);
ignored.open("MRJ43");
ignored.off();
assert.equal(JSON.parse(poisoned.getItem("oo-game-try-progress-v1")).teacher, undefined);

const calls = [];
const loc = createTeacher({
  localStorage: memory(),
  sessionStorage: memory(),
  lang: "ko",
  fetch: async function (url) {
    calls.push(String(url));
    return {
      ok: true,
      json: async function () {
        return { "teacher.button": "선생님", nope: "x", teacher: { off: "끄기" } };
      }
    };
  }
});
await loc.ready;
assert.equal(loc.lang, "ko");
assert.equal(loc.usingLocale, true);
assert.equal(loc.text("teacher.button"), "선생님");
assert.equal(loc.text("teacher.off"), "끄기");
assert.equal(loc.text("teacher.check"), "Check");
const aliased = createTeacher({
  localStorage: memory(),
  sessionStorage: memory(),
  lang: "ko",
  fetch: async function () {
    return { ok: true, json: async function () { return { "ui.teacher.button": "선생님", "ui.teacher.wrong": "아니에요" }; } };
  }
});
await aliased.ready;
assert.equal(aliased.text("teacher.button"), "선생님");
assert.equal(aliased.text("teacher.wrong"), "아니에요");
assert.equal(aliased.text("teacher.skip"), "Skip this part");
assert.equal(calls[0].endsWith("/content/locale/ko.ui.json"), true);

const missing = createTeacher({
  localStorage: memory(),
  sessionStorage: memory(),
  lang: "es",
  fetch: async function () { throw new Error("missing"); }
});
await missing.ready;
assert.equal(missing.usingLocale, false);
assert.equal(missing.text("teacher.skip"), "Skip this part");
await missing.setLang("ar-SA");
assert.equal(missing.lang, "ar");
await missing.setLang("zh-CN");
assert.equal(missing.lang, "zh-Hans");
await missing.setLang("pt-PT");
assert.equal(missing.lang, "pt-BR");
await missing.setLang("xx");
assert.equal(missing.lang, "en");

const fake = {
  localStorage: memory(),
  sessionStorage: memory(),
  document: null,
  location: { search: "", origin: "http://localhost" }
};
const api = install(fake);
assert.equal(fake.OOTeacher, api);
assert.equal(typeof api.isOn, "function");
assert.equal(typeof api.open, "function");
assert.equal(typeof api.off, "function");
assert.equal(typeof api.canOpen, "function");
assert.equal(typeof api.markChecked, "function");
assert.equal(typeof api.doAgain, "function");
assert.equal(typeof api.skip, "function");
assert.equal(typeof api.mount, "function");
assert.equal(api.isOn(), false);

const messages = [];
const host = {
  localStorage: memory(),
  sessionStorage: memory(),
  location: { origin: "https://mrjkorea.github.io", search: "" },
  parent: { postMessage: function (data) { messages.push(data); } },
  addEventListener: function () {},
  CustomEvent: function CustomEvent(type, init) { this.type = type; this.detail = init.detail; },
  dispatchEvent: function () {}
};
const embedded = createTeacher({
  localStorage: host.localStorage,
  sessionStorage: host.sessionStorage,
  location: host.location,
  target: host,
  fetch: null
});
embedded.open("MRJ43");
embedded.markFinished("L01");
embedded.markChecked("L01");
assert.equal(messages.at(-1).type, "oo-teacher");
assert.equal(messages.at(-1).action, "check");
assert.equal(messages.at(-1).id, "L01");
assert.equal(messages.at(-1).nextId, "L02");

const lockStore = memory();
const locked = createTeacher({ localStorage: lockStore, sessionStorage: memory(), fetch: null });
assert.equal(locked.setLock(true), false);
locked.open("MRJ43");
assert.equal(locked.setLock(true), true);
assert.equal(locked.lock, true);
locked.off();
assert.equal(locked.markFinished("L01"), true);
assert.equal(locked.canOpen("L02"), false);
const lockedDisk = JSON.parse(lockStore.getItem("oo-game-try-progress-v1"));
assert.equal(lockedDisk.lock, true);
assert.equal(lockedDisk.teacher, undefined);
assert.deepEqual(lockedDisk.doneIds, ["L01"]);
locked.open("MRJ43");
assert.equal(locked.markChecked("L01"), true);
locked.off();
assert.equal(locked.canOpen("L02"), true);
assert.equal(locked.canOpen("L03"), false);

const aheadStore = memory();
const ahead = createTeacher({ localStorage: aheadStore, sessionStorage: memory(), fetch: null });
assert.equal(ahead.markFinished("opening"), true);
assert.equal(ahead.markFinished("L01"), true);
const aheadDisk = JSON.parse(aheadStore.getItem(ahead.STORAGE_KEY));
aheadDisk.finished.L02 = true;
if (aheadDisk.doneIds.indexOf("L02") < 0) aheadDisk.doneIds.push("L02");
aheadStore.setItem(ahead.STORAGE_KEY, JSON.stringify(aheadDisk));
assert.equal(ahead.canOpen("L03"), true);
assert.equal(ahead.markFinished("L02"), true);
assert.equal(ahead.isFinished("L02"), true);

console.log("teacher tests passed");
