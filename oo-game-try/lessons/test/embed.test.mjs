import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const context = { console, window: {}, globalThis: {} };
context.window = context;
context.globalThis = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, "player.js"), "utf8"), context);
const embed = context.OOEmbed;
const asset = context.OOAsset;

const messages = [];
const child = {};
const parent = {
  postMessage(msg, origin) {
    messages.push({ msg, origin });
  }
};
child.parent = parent;

const done = embed.postToParent(child, "done", "L01");
assert.equal(done.type, "oo-lesson-done");
assert.equal(done.id, "L01");
assert.equal(messages.length, 1);
assert.equal(messages[0].msg.type, "oo-lesson-done");
assert.equal(messages[0].msg.id, "L01");
assert.equal(messages[0].origin, "*");

const leave = embed.postToParent(child, "leave", "L01");
assert.equal(leave.type, "oo-lesson-leave");
assert.equal(leave.id, "L01");
assert.equal(messages[1].msg.type, "oo-lesson-leave");
assert.equal(messages[1].msg.id, "L01");

const frame = {
  parent: {
    OOTeacher: {
      isOn() { return false; },
      canOpen(id) { return id === "L03"; },
    },
  },
};
assert.equal(embed.shellTeacher(frame).canOpen("L03"), true);
assert.equal(embed.shellTeacher({}), null);
const own = { OOTeacher: { isOn() { return true; }, canOpen() { return true; } } };
assert.equal(embed.shellTeacher(own).isOn(), true);

const same = { postMessage() { throw new Error("a page must not post to itself"); } };
same.parent = same;
const self = embed.postToParent(same, "done", "R10");
assert.equal(self.type, "oo-lesson-done");
assert.equal(self.id, "R10");

const hidden = embed.chromeFor({ embed: "1", lang: "ar" });
assert.equal(hidden.embed, true);
assert.equal(hidden.showIndex, false);
assert.equal(hidden.showLessonJump, false);
assert.equal(hidden.showLeave, true);
assert.equal(hidden.dir, "rtl");
assert.equal(hidden.lang, "ar");

const shown = embed.chromeFor({ embed: "0", lang: "ko" });
assert.equal(shown.showIndex, true);
assert.equal(shown.showLeave, false);
assert.equal(shown.dir, "ltr");

const player = fs.readFileSync(path.join(root, "player.js"), "utf8");
assert.equal(player.includes('params.get("embed") === "1"'), true);
assert.equal(player.includes('postToParent(window, "done"'), true);
assert.equal(player.includes('postToParent(window, "leave"'), true);
assert.equal(player.includes("oo-lesson-done"), true);
assert.equal(player.includes("oo-lesson-leave"), true);
assert.equal(player.includes("review/zap-transfer.mp4"), true);
assert.equal(player.includes("review/explode-pop.mp4"), true);
assert.equal(player.includes("review/rebuild.mp4"), true);
assert.equal(player.includes("lesson."), true);
assert.equal(player.includes("speech.stopKey"), true);
assert.equal(player.includes("speech.whenIdle()"), true);
assert.equal(player.includes("1600"), true);
assert.equal(player.includes("voice-map.json"), true);
assert.equal(player.includes(".ui.json"), true);

asset.setVoiceMap({
  "lesson.tease.01": { url: "https://example.test/hal/tease-01.mp3", voice: "hal3" },
  "lesson.upset.01": { url: "../../oo-lessons-try/harper/upset.mp3", voice: "harper" },
  "lesson.tease.02": { url: "../../oo-lessons-try/harper/nope.mp3", voice: "hal3" }
});
assert.equal(asset.resolveVoiceUrl("voice/drone/tease-01.mp3"), "https://example.test/hal/tease-01.mp3");
assert.equal(asset.resolveVoiceUrl("voice/drone/upset-01.mp3").includes("harper"), false);
assert.equal(asset.resolveVoiceUrl("voice/drone/upset-01.mp3").includes("upset-01.mp3"), true);
assert.equal(asset.resolveVoiceUrl("voice/drone/tease-02.mp3").includes("harper"), false);
assert.equal(asset.resolveVoiceUrl("../../oslo-try/voice/drone/tease-03.mp3").endsWith("tease-03.mp3"), true);

asset.setVoiceMap({
  "lesson.upset.04": {
    url: "../operation-override-media/game-try/voice/hal3/lesson/upset-04.mp3",
    voice: "hal3",
  },
});
assert.equal(
  asset.resolveVoiceUrl("voice/drone/upset-04.mp3"),
  "https://mrjkorea.github.io/operation-override-media/game-try/voice/hal3/lesson/upset-04.mp3",
);

const play = fs.readFileSync(path.join(root, "play.html"), "utf8");
assert.equal(play.includes("boot.mjs"), true);
assert.equal(play.includes("gate.js"), true);

assert.equal(asset.stripIsolates("\u2066fff\u2069"), "fff");
assert.equal(asset.captionMatchesKeys("\u2066fff\u2069", "fff"), true);
assert.equal(asset.captionMatchesKeys("\u2066fff\u2069", ["f", "f", "f"]), true);
assert.equal(asset.captionMatchesKeys("\u2066How now brown cow?\u2069", "How now brown cow?"), true);
assert.equal(asset.captionMatchesKeys("\u2067F\u2068J\u2069", "FJ"), true);
assert.equal(asset.captionMatchesKeys("\u2066fff\u2069", "ff"), false);

const arUi = JSON.parse(fs.readFileSync(path.join(root, "../content/locale/ar.ui.json"), "utf8"));
const arLines = JSON.parse(fs.readFileSync(path.join(root, "../content/locale/ar.json"), "utf8"));
assert.equal(asset.captionMatchesKeys(arLines["01-france.sound.01"], "fff"), true);
assert.equal(asset.captionMatchesKeys(arLines["01-france.dict.02"], "f f f"), true);
assert.equal(asset.captionMatchesKeys(arLines["38-south-africa.dict.03"], "How now brown cow?"), true);
assert.equal(asset.showUi("ui.final.timer", arUi, "Time left: {s}"), "");
assert.equal(asset.showUi("ui.final.timeout", arUi, "Time is up."), "");
assert.equal(asset.showUi("ui.stage.meet", arUi, "Meet the key").includes("\u2066") || asset.showUi("ui.stage.meet", arUi, "Meet the key").length > 0, true);
const kept = asset.filterUi(arUi);
assert.equal(Object.prototype.hasOwnProperty.call(kept, "ui.final.timer"), false);
assert.equal(Object.prototype.hasOwnProperty.call(kept, "ui.final.timeout"), false);
assert.equal(player.includes("ui.final.timer"), true);
assert.equal(player.includes("ui.final.timeout"), true);
assert.equal(player.includes("Time left"), false);
assert.equal(player.includes("Time is up"), false);

console.log("embed tests passed");
