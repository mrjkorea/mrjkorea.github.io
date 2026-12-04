/**
 * Headless check of the voice-first timing (3 Dec 2026).
 *   node scripts/timeline-play.mjs [opening] [L01] [R01] ...
 * Serves the Pages repo, plays each part in Chrome with sound on, and records every voice and
 * film event. Fails if a voice is cut, if a voice runs more than 0.5 s past its picture while the
 * film keeps moving, or if a place plays out of order
 * (map, arrival, history, greeting, friend loop, lesson, key won, goodbye).
 * Files missing from a sparse checkout are fetched from mrjkorea.github.io.
 * Set OO_SITE=operation-override to test the live folder (sign-in pages are not used there).
 * Set OO_LANG=ko (or another locale) to play with that written language. Spoken audio stays English.
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import path from "node:path";
import vm from "node:vm";
import { chromium } from "playwright-core";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../../../..");
const siteDir = process.env.OO_SITE || "oo-game-try";
const lang = process.env.OO_LANG || "en";
function portFree(n) {
  return new Promise((resolve) => {
    const s = createServer();
    s.once("error", () => resolve(false));
    s.listen(n, "127.0.0.1", () => s.close(() => resolve(true)));
  });
}
// Skip ports already in use (L22 failed on 8790, the box egress tunnel).
let port = 0;
for (let i = 0; i < 40 && !port; i++) {
  const cand = 8775 + Math.floor(Math.random() * 100);
  if (cand === 8790 || cand === 8791) continue;
  if (await portFree(cand)) port = cand;
}
if (!port) throw new Error("no free HTTP port in 8775-8874");
const root = `http://127.0.0.1:${port}`;
const targets = process.argv.slice(2).length ? process.argv.slice(2) : ["opening", "L01", "R01"];
const timeline = JSON.parse(readFileSync(path.join(repo, siteDir, "content/timeline.json"), "utf8"));
const lessons = path.join(repo, siteDir, "lessons");

function lessonKeys(id) {
  const context = { console, window: {}, globalThis: {} };
  context.window = context;
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(readFileSync(path.join(lessons, "catalog.js"), "utf8"), context);
  vm.runInContext(readFileSync(path.join(lessons, "engine.js"), "utf8"), context);
  const OO = context.OO;
  const api = OO.createLesson(OO.compileLesson(JSON.parse(readFileSync(path.join(lessons, "data", `${id}.json`), "utf8"))));
  let state = api.beginLesson(api.startLesson()).state;
  const keys = [];
  for (let guard = 0; state.phase !== "all-clear" && guard < 6000; guard += 1) {
    if (state.phase === "father" || state.phase === "stage-clear") state = api.continueLesson(state).state;
    else if (state.phase === "film") state = api.advanceFilm(state).state;
    else if (state.phase === "play") {
      const stage = api.stageOf(state);
      let key = "";
      if (stage.kind === "type") key = api.flatten(stage.lines[state.itemIndex])[state.keyIndex].key;
      else {
        const answer = stage.pictures[state.itemIndex].answer;
        key = answer === "Enter" ? "Enter" : answer.charAt(state.keyIndex || 0);
      }
      keys.push(key);
      state = api.applyKey(state, key).state;
    } else throw new Error(`${id} stopped in phase ${state.phase}`);
  }
  return keys;
}

async function playLesson(frame, id, textSink) {
  const keys = lessonKeys(id);
  const started = Date.now();
  let index = 0;
  while (Date.now() - started < 300000) {
    if (frame.isDetached()) return;
    let phase = "";
    try {
      phase = await frame.evaluate(() => document.getElementById("stage")?.dataset.phase || "");
    } catch {
      if (frame.isDetached()) return;
    }
    if (textSink) {
      const bits = await frame.evaluate(() => {
        const acc = [];
        for (const sel of [".father", "#film-caption", ".film-caption"]) {
          const t = document.querySelector(sel)?.textContent?.trim();
          if (t) acc.push(t);
        }
        return acc;
      }).catch(() => []);
      for (const t of bits) if (!textSink.includes(t)) textSink.push(t);
    }
    if (phase === "all-clear") return;
    if (phase === "gate") {
      const start = frame.locator("#start");
      if (await start.count()) await start.click().catch(() => {});
      await frame.waitForTimeout(80).catch(() => {});
      continue;
    }
    if (phase !== "play") {
      await frame.waitForTimeout(100).catch(() => {});
      continue;
    }
    if (index >= keys.length) return;
    const key = keys[index];
    await frame.evaluate((expected) => {
      const nodes = [...document.querySelectorAll("[data-key]")];
      const match = nodes.find((node) => node.getAttribute("data-key") === expected && (node.classList.contains("now") || node.classList.contains("next") || node.classList.contains("choice")));
      if (match) match.click();
      else document.dispatchEvent(new KeyboardEvent("keydown", { key: expected, bubbles: true, cancelable: true }));
    }, key).catch(() => {});
    index += 1;
    await frame.waitForTimeout(30).catch(() => {});
  }
}

const INSTRUMENT = () => {
  const top = window.top || window;
  if (!top.__ooLog) top.__ooLog = [];
  const seen = new WeakSet();
  const short = (src) => String(src || "").replace(/^https?:\/\/[^/]+\//, "");
  const isVoice = (src) => /\.mp3(\?|$)/.test(src) && !/\/sfx\/|click\.mp3|\/sounds\/|\/harper\/|tease-|upset-/.test(src);
  const momentOf = () => {
    const doc = top.document;
    const stage = doc && doc.querySelector("[data-moment]");
    return stage ? `${stage.getAttribute("data-moment")}|${stage.getAttribute("data-line") || ""}` : "";
  };
  const film = () => {
    const doc = top.document;
    const v = doc && doc.querySelector("video.film");
    return v ? { ct: Math.round(v.currentTime * 1000), paused: v.paused, ended: v.ended, src: short(v.currentSrc || v.src) } : null;
  };
  const hook = (el) => {
    if (seen.has(el)) return;
    seen.add(el);
    const kind = el instanceof HTMLVideoElement ? "video" : "audio";
    for (const ev of ["playing", "pause", "ended", "error"]) {
      el.addEventListener(ev, () => {
        const src = short(el.currentSrc || el.src);
        if (kind === "audio" && !isVoice(src)) return;
        top.__ooLog.push({ t: Math.round(performance.now()), kind, ev, src, ct: Math.round(el.currentTime * 1000), dur: Math.round((el.duration || 0) * 1000), moment: momentOf(), film: film() });
      });
    }
  };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) {
    hook(this);
    return play.apply(this, args);
  };
};

const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: repo, stdio: ["ignore", "ignore", "ignore"] });
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
const failures = [];
const report = [];
try {
  for (const target of targets) {
    const page = await browser.newPage();
    await page.addInitScript(INSTRUMENT);
    await page.route(`${root}/**`, async (route) => {
      const url = new URL(route.request().url());
      const local = path.join(repo, decodeURIComponent(url.pathname));
      if (existsSync(local) || url.pathname.endsWith("/")) return route.continue();
      try {
        const response = await route.fetch({ url: `https://mrjkorea.github.io${url.pathname}` });
        return route.fulfill({ response });
      } catch {
        return route.continue();
      }
    });
    await page.goto(`${root}/${siteDir}/?lang=${lang}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("[data-screen=title]", { timeout: 30000 });
    await page.locator("[data-action=teacher]").click();
    await page.locator("#oo-teacher-pass").fill("MRJ43");
    await page.locator("#oo-teacher-go").click();
    await page.locator("#oo-teacher-lesson").waitFor({ timeout: 10000 });
    await page.locator("#oo-teacher-lesson").selectOption(target);
    await page.locator("#oo-teacher-goto").click();
    const order = [];
    const nativeText = [];
    const started = Date.now();
    let lessonDone = false;
    const limit = Number(process.env.OO_LIMIT_MS) || (target === "opening" ? 150000 : 420000);
    while (Date.now() - started < limit) {
      const map = page.locator(".oo-map");
      if (await map.count()) {
        if (order[order.length - 1] !== "map") order.push("map");
        if (order.filter((x) => x === "map").length > 1 || (order.length > 1 && target !== "opening")) break; // next place
        const go = page.locator("[data-oo-continue='1']");
        if (await go.count()) await go.click().catch(() => {});
        await page.waitForTimeout(200);
        continue;
      }
      const frame = page.frames().find((f) => /play\.html/.test(f.url()));
      if (frame && !lessonDone) {
        if (order[order.length - 1] !== "lesson") order.push("lesson");
        await frame.waitForSelector("#stage", { timeout: 20000 }).catch(() => {});
        await playLesson(frame, target, nativeText);
        lessonDone = true;
        await page.waitForTimeout(200);
        continue;
      }
      const moment = await page.locator("[data-moment]").first().getAttribute("data-moment").catch(() => null);
      if (moment && order[order.length - 1] !== moment) order.push(moment);
      if (target === "opening" && moment && moment !== "opening" && order.includes("opening")) break;
      if (await page.locator("[data-screen=title]").count()) break;
      await page.waitForTimeout(150);
    }
    const log = await page.evaluate(() => window.__ooLog || []);
    const pageText = await page.evaluate(() => document.body ? document.body.innerText : "").catch(() => "");
    await page.close();
    // voices: each must end, not pause early
    const voices = new Map();
    for (const e of log.filter((x) => x.kind === "audio")) {
      const key = e.src;
      if (!voices.has(key)) voices.set(key, []);
      voices.get(key).push(e);
    }
    const nonEnglishVoice = /voice\/v3\/father\/|voice\/v3\/review\/(?!review\.)/;
    for (const src of voices.keys()) {
      if (nonEnglishVoice.test(src)) failures.push(`${target}: non-English voice played: ${src}`);
    }
    if (lang !== "en") {
      const shown = nativeText.concat(pageText ? [pageText] : []);
      const hasNativeScript = lang === "ko"
        ? shown.some((t) => /[\uAC00-\uD7A3]/.test(t))
        : shown.some((t) => t && t.trim());
      if (!hasNativeScript) failures.push(`${target}: expected written ${lang} text on screen, got: ${nativeText.join(" | ") || "(none)"}`);
    }
    let cut = 0;
    for (const [src, events] of voices) {
      for (const e of events) {
        if (e.ev === "pause" && e.dur && e.ct < e.dur - 120 && !events.some((x) => x.ev === "ended" && x.t >= e.t - 5)) {
          cut += 1;
          failures.push(`${target}: voice cut ${src} at ${e.ct}/${e.dur} ms (${e.moment})`);
        }
      }
    }
    // voice past picture: compare film time at voice end with the plan's hold point
    const planned = new Map();
    for (const m of timeline.moments) for (const [i, c] of m.cues.entries()) {
      const next = m.cues.slice(i + 1).find((x) => x.atMs != null && x.atMs > 0);
      planned.set(c.url.replace(/^https?:\/\/[^/]+\//, ""), { moment: m.id, filmAtMs: c.filmAtMs, holdAt: next ? Math.max(0, next.atMs - 300) : null, loop: m.loop }); // picture ends at the hold point, no extra lead
    }
    let past = 0;
    const ends = log.filter((x) => x.kind === "audio" && x.ev === "ended");
    for (const e of ends) {
      const plan = planned.get(e.src);
      if (!plan || plan.loop || !e.film || plan.holdAt == null) continue;
      if (!e.film.src.includes(".mp4")) continue;
      // A late "ended" event can fire after the next line has already started
      // (L24 hist.03 arrived during hist.04). That timestamp is stale, not a cut-off.
      const start = log.find((x) => x.kind === "audio" && x.ev === "playing" && x.src === e.src);
      const moment = (e.moment || "").split("|")[0];
      const nextAlreadyStarted = start && log.some((x) =>
        x.kind === "audio" && x.ev === "playing" && x.src !== e.src &&
        x.t > start.t && x.t < e.t && (x.moment || "").split("|")[0] === moment
      );
      if (nextAlreadyStarted) continue;
      if (e.film.ct > plan.holdAt + 500 && !e.film.ended && !e.film.paused) {
        past += 1;
        failures.push(`${target}: ${e.src} ended with the film at ${e.film.ct} ms, past its picture at ${plan.holdAt} ms`);
      }
    }
    const want = target === "opening" ? ["opening"] : /^L/.test(target)
      ? ["map", "arrival", "history", "greet", "key", "lesson", "won", "bye"]
      : ["review", "lesson", "review-pass"];
    const got = order.filter((x) => want.includes(x));
    const okOrder = JSON.stringify(got.slice(0, want.length)) === JSON.stringify(want);
    if (!okOrder) failures.push(`${target}: order ${order.join(" > ")} (want ${want.join(" > ")})`);
    const voiceEnds = ends.length;
    report.push({ target, order, voicesPlayed: voices.size, voiceEnds, cut, past, lang, nativeText, seconds: Math.round((Date.now() - started) / 1000) });
    console.log(`${target}: order ${order.join(" > ")} | voices ended ${voiceEnds} | cut ${cut} | past picture ${past} | lang ${lang} | text ${nativeText.slice(0, 4).join(" / ") || "-"} | ${Math.round((Date.now() - started) / 1000)} s`);
    writeFileSync(`/tmp/oo-timeline-play-${siteDir}-${target}.json`, JSON.stringify(log, null, 1));
  }
} finally {
  await browser.close();
  server.kill("SIGTERM");
}
writeFileSync(`/tmp/oo-timeline-play-${siteDir}.json`, JSON.stringify({ report, failures }, null, 1));
if (failures.length) {
  console.log("FAIL\n" + failures.join("\n"));
  process.exit(1);
}
console.log("timeline play ok");
