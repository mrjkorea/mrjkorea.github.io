import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("./study-world.js", import.meta.url), "utf8");
const context = {};
vm.runInNewContext(source, context);
const SW = context.OOStudyWorld;

function memory() {
  const map = new Map();
  return {
    map,
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    removeItem(key) { map.delete(key); }
  };
}

test("item ids are lesson-01, review-01, and ending", () => {
  assert.equal(SW.itemIdFor("L01"), "lesson-01");
  assert.equal(SW.itemIdFor("L40"), "lesson-40");
  assert.equal(SW.itemIdFor("R01"), "review-01");
  assert.equal(SW.itemIdFor("R10"), "review-10");
  assert.equal(SW.itemIdFor("ending"), "ending");
  assert.equal(SW.itemIdFor("opening"), "");
  assert.equal(SW.itemIdFor("L1"), "");
  assert.equal(SW.storyIdFor("lesson-07"), "L07");
  assert.equal(SW.storyIdFor("review-03"), "R03");
  assert.equal(SW.progressKey(" Ada "), "operation-override-progress-v1:Ada");
});

test("the shared progress record is ignored", () => {
  const store = memory();
  const legacy = JSON.stringify({ finished: { L01: true }, doneIds: ["L01"] });
  store.setItem(SW.LEGACY_PROGRESS, legacy);
  store.setItem("oo-game-try-story-v1", "keep-me");
  SW.installStorage(store, { studentId: () => "ada" });

  assert.equal(store.getItem(SW.LEGACY_PROGRESS), null);
  assert.equal(store.map.get(SW.LEGACY_PROGRESS), legacy);
  assert.equal(store.getItem("oo-game-try-story-v1"), null);
  store.removeItem("oo-game-try-story-v1");
  assert.equal(store.map.get("oo-game-try-story-v1"), "keep-me");

  store.setItem(SW.LEGACY_PROGRESS, JSON.stringify({
    finished: { L02: true, opening: true },
    doneIds: ["opening", "L02"]
  }));
  assert.equal(store.map.get(SW.LEGACY_PROGRESS), legacy);
  const saved = JSON.parse(store.map.get(SW.progressKey("ada")));
  assert.equal(saved.finished.L02, true);
  assert.equal(typeof saved.updatedAt, "number");
});

test("one student record is not copied onto another student", () => {
  const ada = memory();
  const bee = memory();
  SW.installStorage(ada, { studentId: () => "ada" });
  SW.installStorage(bee, { studentId: () => "bee" });
  ada.setItem(SW.LEGACY_PROGRESS, JSON.stringify({ finished: { L03: true }, doneIds: ["L03"] }));
  assert.equal(bee.getItem(SW.LEGACY_PROGRESS), null);
  assert.equal(bee.map.has(SW.progressKey("ada")), false);
  assert.equal(JSON.parse(ada.map.get(SW.progressKey("ada"))).finished.L03, true);
});

test("one noteScore call per lesson, with words typed cleanly, and one for the ending", () => {
  const engine = {};
  vm.runInNewContext(readFileSync(new URL("./lessons/engine.js", import.meta.url), "utf8"), engine);
  const calls = [];
  context.window = {
    MRJ_AUTH: {
      student() { return "ada"; },
      noteScore(body) { calls.push(body); return { ok: true }; }
    }
  };
  const session = memory();
  const raw = {
    id: "L03",
    kind: "lesson",
    father: { text: "Use the keys.", url: "father.mp3" },
    words: { cat: {}, fan: {} },
    stages: [{
      id: "practice",
      name: "Practice",
      kind: "type",
      lines: [["cat", " ", "fan"]]
    }]
  };
  const api = engine.OO.createLesson(engine.OO.compileLesson(raw));
  const score = SW.startWordScore(api.STAGES);
  let state = api.newState(0, { fatherHeard: true });
  function press(key) {
    const prev = state;
    const out = api.applyKey(state, key);
    score.observe(prev, out.state);
    state = out.state;
    return out;
  }
  for (const key of ["c", "a", "t", " ", "x", "f", "a", "n"]) press(key);
  assert.equal(calls.length, 0);
  assert.equal(score.total, 2);
  assert.equal(score.cleanCount(), 1);

  const today = SW.localDate(new Date());
  assert.match(today, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(SW.noteCompletion("lesson-03", score.cleanCount(), score.total, session), true);
  assert.equal(SW.noteCompletion("lesson-03", 2, 2, session), false);
  assert.equal(calls.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), {
    program: "operation-override",
    itemId: "lesson-03",
    scoreValue: 1,
    scoreMax: 2,
    localDate: today
  });

  assert.equal(SW.noteCompletion("lesson-04", 5, 5, session), true);
  assert.equal(SW.noteCompletion("ending", 1, 1, session), true);
  assert.equal(SW.noteCompletion("ending", 1, 1, session), false);
  assert.equal(SW.noteCompletion("review-01", 1, 1, session), false);
  assert.equal(calls.length, 3);
  assert.equal(calls[1].itemId, "lesson-04");
  assert.equal(calls[1].scoreValue, 5);
  assert.equal(calls[1].scoreMax, 5);
  assert.deepEqual(JSON.parse(JSON.stringify(calls[2])), {
    program: "operation-override",
    itemId: "ending",
    scoreValue: 1,
    scoreMax: 1,
    localDate: today
  });

  context.window.MRJ_AUTH = { student() { return ""; }, noteScore(body) { calls.push(body); } };
  const quiet = memory();
  assert.equal(SW.noteCompletion("lesson-05", 1, 1, quiet), false);
  assert.equal(calls.length, 3);
});

test("a newer server record replaces an empty browser, and an older one does not", () => {
  assert.equal(SW.preferRemote("", JSON.stringify({ finished: { L04: true }, updatedAt: 5 })), true);
  assert.equal(SW.preferRemote(JSON.stringify({ updatedAt: 9, finished: {} }), JSON.stringify({ updatedAt: 4 })), false);
  assert.equal(SW.preferRemote(JSON.stringify({ updatedAt: 4 }), JSON.stringify({ updatedAt: 9 })), true);
  assert.equal(SW.preferRemote(JSON.stringify({ finished: { L01: true } }), JSON.stringify({ finished: {} })), false);
  assert.equal(SW.preferRemote("", ""), false);
});
