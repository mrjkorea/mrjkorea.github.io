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

test("the shared progress record is ignored and a new completion is noted once", () => {
  const store = memory();
  const legacy = JSON.stringify({ finished: { L01: true }, doneIds: ["L01"] });
  store.setItem(SW.LEGACY_PROGRESS, legacy);
  store.setItem("oo-game-try-story-v1", "keep-me");
  const notes = [];
  SW.installStorage(store, {
    studentId: () => "ada",
    onNote: (item) => notes.push(item)
  });

  assert.equal(store.getItem(SW.LEGACY_PROGRESS), null);
  assert.equal(store.map.get(SW.LEGACY_PROGRESS), legacy);
  assert.equal(store.getItem("oo-game-try-story-v1"), null);
  store.removeItem("oo-game-try-story-v1");
  assert.equal(store.map.get("oo-game-try-story-v1"), "keep-me");

  store.setItem(SW.LEGACY_PROGRESS, JSON.stringify({
    finished: { L02: true, opening: true },
    doneIds: ["opening", "L02"]
  }));
  assert.deepEqual(notes, ["lesson-02"]);
  assert.equal(store.map.get(SW.LEGACY_PROGRESS), legacy);
  const saved = JSON.parse(store.map.get(SW.progressKey("ada")));
  assert.equal(saved.finished.L02, true);
  assert.equal(typeof saved.updatedAt, "number");

  store.setItem(SW.LEGACY_PROGRESS, JSON.stringify({
    finished: { L02: true, opening: true },
    doneIds: ["opening", "L02"]
  }));
  assert.deepEqual(notes, ["lesson-02"]);
});

test("a review completion is scored, and doing it again can score once more", () => {
  const store = memory();
  const notes = [];
  SW.installStorage(store, {
    studentId: () => "ada",
    onNote: (item) => notes.push(item)
  });
  store.setItem(SW.LEGACY_PROGRESS, JSON.stringify({ finished: { R01: true }, doneIds: ["R01"] }));
  assert.deepEqual(notes, ["review-01"]);
  store.setItem(SW.LEGACY_PROGRESS, JSON.stringify({ finished: {}, doneIds: [] }));
  store.setItem(SW.LEGACY_PROGRESS, JSON.stringify({ finished: { R01: true }, doneIds: ["R01"] }));
  assert.deepEqual(notes, ["review-01", "review-01"]);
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

test("a score that cannot be sent does not stick, so the next writer can send it", () => {
  const store = memory();
  const notes = [];
  const bridge = SW.installStorage(store, {
    studentId: () => "ada",
    onNote: (item) => {
      notes.push(item);
      return false;
    }
  });
  store.setItem(SW.LEGACY_PROGRESS, JSON.stringify({ finished: { L05: true }, doneIds: ["L05"] }));
  assert.deepEqual(notes, ["lesson-05"]);
  const noted = JSON.parse(store.map.get("operation-override-noted-v1:ada") || "{}");
  assert.equal(noted["lesson-05"], undefined);
  assert.equal(bridge.claim("ending"), true);
  assert.equal(bridge.claim("ending"), false);
  bridge.release("ending");
  assert.equal(bridge.claim("ending"), true);
});

test("a newer server record replaces an empty browser, and an older one does not", () => {
  assert.equal(SW.preferRemote("", JSON.stringify({ finished: { L04: true }, updatedAt: 5 })), true);
  assert.equal(SW.preferRemote(JSON.stringify({ updatedAt: 9, finished: {} }), JSON.stringify({ updatedAt: 4 })), false);
  assert.equal(SW.preferRemote(JSON.stringify({ updatedAt: 4 }), JSON.stringify({ updatedAt: 9 })), true);
  assert.equal(SW.preferRemote(JSON.stringify({ finished: { L01: true } }), JSON.stringify({ finished: {} })), false);
  assert.equal(SW.preferRemote("", ""), false);
});
