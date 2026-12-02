import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { installDom } from "./dom-shim.mjs";
import { FALLBACK_PINS } from "../pins-fallback.js";
import {
  ASSETS,
  COPY,
  HOME_PERCENT,
  droneArc,
  flyArc,
  flyTo,
  normalizeId,
  spotFor,
} from "../map.js";

const realPins = JSON.parse(fs.readFileSync(new URL("../../../operation-override/assets/map/map-pins.json", import.meta.url), "utf8"));

function sheet() {
  return realPins;
}

async function mounted(host) {
  for (let i = 0; i < 12; i += 1) {
    const node = host.querySelector(".oo-map");
    if (node) return node;
    await Promise.resolve();
  }
  throw new Error("map did not mount");
}

test("arc lifts the balloon and the drone leads", () => {
  const from = HOME_PERCENT.slice();
  const to = spotFor(realPins, "L01");
  assert.deepEqual(flyArc(from, to, 0), from);
  assert.deepEqual(flyArc(from, to, 1), to);
  const mid = flyArc(from, to, 0.5);
  assert.ok(mid[1] < (from[1] + to[1]) / 2);
  const balloon = flyArc(from, to, 0.4);
  const drone = droneArc(from, to, 0.4);
  assert.ok(drone[0] > balloon[0]);
  assert.ok(drone[1] < balloon[1]);
  assert.equal(droneArc(from, to, 1)[0], to[0]);
  assert.equal(droneArc(from, to, 1)[1], to[1] - 3.2);
});

test("ids and the live pin file", () => {
  assert.equal(normalizeId("home"), "home");
  assert.equal(normalizeId("opening"), "home");
  assert.equal(normalizeId(1), "L01");
  assert.equal(normalizeId("l20"), "L20");
  assert.equal(normalizeId("L99"), "L99");
  assert.equal(realPins.places.length, 40);
  assert.deepEqual(FALLBACK_PINS, realPins);
  assert.deepEqual(spotFor(realPins, "L01"), [(522 / 1280) * 100, (248 / 720) * 100]);
  assert.deepEqual(HOME_PERCENT, [18, 42]);
  assert.equal(spotFor(realPins, "home")[0], 18);
  assert.equal(ASSETS.pins.includes("operation-override/assets/map/map-pins.json"), true);
  assert.equal(ASSETS.still.includes("operation-override/assets/map/world-map.webp"), true);
  assert.equal(ASSETS.drone.includes("operation-override/assets/sprites/drone-stage-hover.webp"), true);
  assert.equal(ASSETS.balloon.some((url) => url.includes("game-try/sprites/balloon-map.webp")), true);
  assert.equal(ASSETS.loop.some((url) => url.includes("game-try/map/world-map-loop.mp4")), true);
  for (const value of Object.values(COPY)) assert.equal(/walk/i.test(value), false);
});

test("flyTo stays up with no timer, then resolves done", async () => {
  installDom();
  const host = document.createElement("div");
  document.body.append(host);
  let value = null;
  const pending = flyTo(host, "home", "L01", { pins: sheet(), reducedMotion: true });
  pending.then((result) => { value = result; });
  await mounted(host);
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(value, null);
  assert.equal(host.querySelector("[data-oo-title]").textContent, "Off to Paris, France");
  assert.equal(host.querySelector("[data-oo-motion]").dataset.ooMotion, "reduced");
  const balloon = host.querySelector("[data-oo-balloon]");
  assert.ok(Math.abs(parseFloat(balloon.style.left) - (522 / 1280) * 100) < 0.01);
  assert.ok(Math.abs(parseFloat(balloon.style.top) - (248 / 720) * 100) < 0.01);
  assert.equal(balloon.classList.contains("face-left"), false);
  const drone = host.querySelector("[data-oo-drone]");
  assert.ok(parseFloat(drone.style.top) < parseFloat(balloon.style.top));
  const route = host.querySelector(".oo-route-line").getAttribute("d");
  assert.match(route, /^M 18 42 Q /);
  assert.match(route, /40\.781 34\.444$/);
  assert.equal(host.querySelector("video"), null);
  host.querySelector("[data-oo-continue]").click();
  assert.equal(await pending, "done");
  assert.equal(host.querySelector(".oo-map"), null);
});

test("a tap on the map resolves done and a westward hop faces left", async () => {
  installDom();
  const host = document.createElement("div");
  document.body.append(host);
  const pending = flyTo(host, "L02", "L01", { pins: sheet(), reducedMotion: true, visited: ["L02"] });
  await mounted(host);
  assert.equal(host.querySelector("[data-oo-balloon]").classList.contains("face-left"), true);
  assert.ok(host.querySelector('[data-oo-stamp="L02"]'));
  assert.equal(host.querySelector('[data-oo-stamp="L01"]'), null);
  host.querySelector(".oo-map-world").click();
  assert.equal(await pending, "done");
});

test("Leave and Escape resolve leave", async () => {
  const { window } = installDom();
  const host = document.createElement("div");
  document.body.append(host);
  const byButton = flyTo(host, "home", "L01", { pins: sheet(), reducedMotion: true });
  await mounted(host);
  host.querySelector("[data-oo-leave]").click();
  assert.equal(await byButton, "leave");

  const byKey = flyTo(host, "L04", "L05", { pins: sheet(), reducedMotion: true });
  await mounted(host);
  window.dispatchKey("Escape");
  assert.equal(await byKey, "leave");
});

test("landing the picture does not resolve the flight", async () => {
  installDom();
  let frame = 0;
  globalThis.requestAnimationFrame = (fn) => {
    frame += 1;
    queueMicrotask(() => fn(performance.now() + 60000));
    return frame;
  };
  globalThis.cancelAnimationFrame = () => {};
  const host = document.createElement("div");
  document.body.append(host);
  let value = null;
  const pending = flyTo(host, "home", "L01", { pins: sheet(), reducedMotion: false });
  pending.then((result) => { value = result; });
  await mounted(host);
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(host.querySelector(".oo-map").classList.contains("is-landed"), true);
  assert.equal(value, null);
  assert.ok(host.querySelector("video"));
  assert.equal(host.querySelector("video").src.includes("world-map-loop.mp4"), true);
  assert.equal(host.querySelector("[data-oo-balloon]").querySelector(".oo-sprite").src.includes("balloon-map.webp"), true);
  assert.equal(host.querySelector("[data-oo-drone]").querySelector(".oo-sprite").src.includes("drone-stage-hover.webp"), true);
  host.querySelector("[data-oo-continue]").click();
  assert.equal(await pending, "done");
});

test("a missing place says NOT FOUND and can still finish", async () => {
  installDom();
  const host = document.createElement("div");
  document.body.append(host);
  const pending = flyTo(host, "home", "L99", { pins: sheet(), reducedMotion: true });
  await mounted(host);
  assert.equal(host.querySelector("[data-oo-title]").textContent, "NOT FOUND");
  assert.equal(host.querySelector(".oo-map").dataset.ooMissing, "1");
  host.querySelector("[data-oo-continue]").click();
  assert.equal(await pending, "done");
});

test("storage stamps keycaps unless visited is passed", async () => {
  installDom();
  globalThis.localStorage = {
    getItem(key) {
      return key === "oo-game-try-progress-v1" ? JSON.stringify({ doneIds: ["L01", "L02"] }) : null;
    },
  };
  const host = document.createElement("div");
  document.body.append(host);
  const fromStore = flyTo(host, "L02", "L03", { pins: sheet(), reducedMotion: true });
  await mounted(host);
  assert.ok(host.querySelector('[data-oo-stamp="L01"]'));
  assert.ok(host.querySelector('[data-oo-stamp="L02"]'));
  assert.equal(host.querySelector('[data-oo-stamp="L03"]'), null);
  host.querySelector("[data-oo-continue]").click();
  assert.equal(await fromStore, "done");

  const empty = flyTo(host, "home", "L01", { pins: sheet(), reducedMotion: true, visited: [] });
  await mounted(host);
  assert.equal(host.querySelector("[data-oo-stamp]"), null);
  assert.ok(host.querySelector("[data-oo-home]"));
  host.querySelector("[data-oo-continue]").click();
  assert.equal(await empty, "done");
});

test("a new flight resolves the previous one with leave", async () => {
  installDom();
  const host = document.createElement("div");
  document.body.append(host);
  const first = flyTo(host, "home", "L01", { pins: sheet(), reducedMotion: true });
  await mounted(host);
  const second = flyTo(host, "L01", "L02", { pins: sheet(), reducedMotion: true });
  assert.equal(await first, "leave");
  await mounted(host);
  assert.equal(host.querySelector(".oo-map").dataset.ooTo, "L02");
  host.querySelector("[data-oo-continue]").click();
  assert.equal(await second, "done");
});

test("the map module does not schedule a timer", () => {
  const source = fs.readFileSync(new URL("../map.js", import.meta.url), "utf8");
  assert.equal(/\bsetTimeout\b|\bsetInterval\b/.test(source), false);
});
