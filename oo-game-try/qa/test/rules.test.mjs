import assert from "node:assert/strict";
import { captionMatchesTyped, doorKeyHits, isTravelCaption, lessonAllowsPeriod, lessonAllowsShift, pendingReason, playerCandidates, playerSrc, r01FollowsL04, resolveListedUrl, sourceStripsIsolates, stripIsolates, unexpectedNullSlots, urlMatchesNullSlot, walkHits } from "../lib/rules.mjs";

const order = r01FollowsL04(["L01", "L02", "L03", "L04", "R01", "L05"]);
assert.equal(order.ok, true);
assert.equal(r01FollowsL04(["L01", "L04", "L05"]).ok, false);

assert.equal(stripIsolates("\u2066fff\u2069"), "fff");
assert.equal(captionMatchesTyped("\u2066How now brown cow?\u2069", "How now brown cow?"), true);
assert.equal(captionMatchesTyped("\u2066fff\u2069", "fff"), true);
assert.equal(captionMatchesTyped("\u2066F\u2069.", "F."), true);

const stripper = "function read(caption, typed) { return caption.replaceAll('\\u2066', '').replaceAll('\\u2069', '') === typed; }";
assert.equal(sourceStripsIsolates(stripper).ok, true);
assert.equal(sourceStripsIsolates("return text.replace(/[\\u2066\\u2067\\u2068\\u2069]/g, \"\")").ok, true);
assert.equal(sourceStripsIsolates("if (caption === typed) return;").ok, false);
assert.equal(pendingReason("http://127.0.0.1/oo-game-try/teacher/teacher.js"), "");
assert.equal(pendingReason("http://127.0.0.1/oo-game-try/lessons/review/zap-transfer.mp4"), "");
assert.equal(pendingReason("https://mrjkorea.github.io/operation-override-media/game-try/voice/harper/fan.mp3"), "");
assert.equal(pendingReason("http://127.0.0.1/oo-game-try/lessons/pictures/roof.webp"), "");

assert.deepEqual(playerCandidates("../oslo-try/harper/fan.mp3"), ["harper/fan.mp3", "../oslo-try/harper/fan.mp3"]);
assert.equal(playerSrc("pictures/roof.webp"), "pictures/roof.webp");
assert.deepEqual(playerCandidates("../operation-override/assets/objects/L01-fan.webp"), ["../operation-override/assets/objects/L01-fan.webp"]);
assert.deepEqual(playerCandidates("../oslo-try/pictures/ox.webp"), ["../oslo-try/pictures/ox.webp"]);

assert.equal(urlMatchesNullSlot("http://127.0.0.1/oo-game-try/films/13-rio-de-janeiro/greeting.mp4", {
  films: { "13-rio-de-janeiro/greeting": null, "01-france/arrival": { url: "x", accepted: false } },
}), true);
assert.equal(urlMatchesNullSlot("http://127.0.0.1/oo-game-try/films/01-france/arrival.mp4", {
  films: { "13-rio-de-janeiro/greeting": null },
}), false);
assert.deepEqual(unexpectedNullSlots({ films: { "13-rio-de-janeiro/greeting": null, "01-france/arrival": null } }), ["01-france/arrival"]);

assert.equal(isTravelCaption("opening.film.17", "opening", "Stay close to me. We have a long walk ahead."), true);
assert.equal(isTravelCaption("26-cuba.greet.01", "26-cuba", "Come, walk down my street."), false);
assert.equal(doorKeyHits("The drone stole the door key.").length, 1);
assert.equal(doorKeyHits("Dad's magnet pulls the keycap.").length, 0);
assert.equal(walkHits("We have a long walk ahead.").length, 1);
assert.equal(lessonAllowsShift("L36"), false);
assert.equal(lessonAllowsShift("L37"), true);
assert.equal(lessonAllowsShift("R10"), true);
assert.equal(lessonAllowsShift("R09"), false);
assert.equal(lessonAllowsPeriod("L12"), false);
assert.equal(lessonAllowsPeriod("L13"), true);
assert.equal(
  resolveListedUrl("../operation-override-media/game-try/films/opening-film.mp4"),
  "https://mrjkorea.github.io/operation-override-media/game-try/films/opening-film.mp4",
);
assert.equal(
  resolveListedUrl("../operation-override/assets/audio/opening/opening.film.01.mp3"),
  "https://mrjkorea.github.io/operation-override/assets/audio/opening/opening.film.01.mp3",
);
assert.equal(resolveListedUrl("https://mrjkorea.github.io/oo-game-try/x.mp3"), "https://mrjkorea.github.io/oo-game-try/x.mp3");
assert.equal(
  resolveListedUrl("../oo-lessons-try/harper/act.mp3"),
  "https://mrjkorea.github.io/oo-lessons-try/harper/act.mp3",
);
assert.equal(
  resolveListedUrl("../oslo-try/harper/fish.mp3"),
  "https://mrjkorea.github.io/oslo-try/harper/fish.mp3",
);

console.log("rules ok");
