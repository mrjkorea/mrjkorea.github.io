/**
 * Headless play: opening, L01, L02, L03 with the real teacher.js.
 * The teacher is not signed in and the lock stays off.
 * The flight to L03 must stamp L01 and L02.
 * A second page checks that Go to leaves the title after the password.
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import vm from "node:vm";
import { chromium } from "playwright-core";

const here = path.dirname(fileURLToPath(import.meta.url));

function findRepo() {
  let dir = path.resolve(here);
  for (let step = 0; step < 8; step += 1) {
    if (existsSync(path.join(dir, "oo-game-try", "index.html")) && existsSync(path.join(dir, "oo-game-try", "teacher", "teacher.js"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error("Could not find the Pages repo");
}

const repo = findRepo();
const port = 8773;
const root = `http://127.0.0.1:${port}`;
const lessons = path.join(repo, "oo-game-try", "lessons");

function lessonKeys(id) {
  const context = { console, window: {}, globalThis: {} };
  context.window = context;
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(readFileSync(path.join(lessons, "catalog.js"), "utf8"), context);
  vm.runInContext(readFileSync(path.join(lessons, "engine.js"), "utf8"), context);
  const OO = context.OO;
  const file = path.join(lessons, "data", `${id}.json`);
  const api = OO.createLesson(OO.compileLesson(JSON.parse(readFileSync(file, "utf8"))));
  let state = api.beginLesson(api.startLesson()).state;
  const keys = [];
  let guard = 0;
  while (state.phase !== "all-clear" && guard < 4000) {
    guard += 1;
    if (state.phase === "father" || state.phase === "stage-clear") {
      state = api.continueLesson(state).state;
    } else if (state.phase === "film") {
      state = api.advanceFilm(state).state;
    } else if (state.phase === "play") {
      const stage = api.stageOf(state);
      let key = "";
      if (stage.kind === "type") key = api.flatten(stage.lines[state.itemIndex])[state.keyIndex].key;
      else {
        const answer = stage.pictures[state.itemIndex].answer;
        key = answer === "Enter" ? "Enter" : answer.charAt(state.keyIndex || 0);
      }
      keys.push(key);
      state = api.applyKey(state, key).state;
    } else {
      throw new Error(`${id} stopped in phase ${state.phase}`);
    }
  }
  if (state.phase !== "all-clear") throw new Error(`${id} key list did not finish`);
  return keys;
}

async function playLesson(frame, id) {
  const keys = lessonKeys(id);
  const started = Date.now();
  let index = 0;
  while (Date.now() - started < 120000) {
    if (frame.isDetached()) return;
    let phase = "";
    try {
      phase = await frame.evaluate(() => document.getElementById("stage")?.dataset.phase || "");
    } catch (error) {
      if (frame.isDetached()) return;
      throw error;
    }
    if (phase === "all-clear") return;
    if (phase === "gate") {
      const start = frame.locator("#start");
      if (await start.count()) await start.click();
      await frame.waitForTimeout(50).catch(() => {});
      continue;
    }
    if (phase !== "play") {
      await frame.waitForTimeout(80).catch(() => {});
      continue;
    }
    if (index >= keys.length) throw new Error(`${id} still playing after ${keys.length} keys`);
    const key = keys[index];
    try {
      await frame.evaluate((expected) => {
        const nodes = [...document.querySelectorAll("[data-key]")];
        const match = nodes.find((node) => {
          if (node.getAttribute("data-key") !== expected) return false;
          return node.classList.contains("now") || node.classList.contains("next") || node.classList.contains("choice");
        });
        if (match) match.click();
        else document.dispatchEvent(new KeyboardEvent("keydown", { key: expected, bubbles: true, cancelable: true }));
      }, key);
    } catch (error) {
      if (frame.isDetached()) return;
      throw error;
    }
    index += 1;
    await frame.waitForTimeout(16).catch(() => {});
  }
  throw new Error(`${id} did not reach all-clear`);
}

const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
  cwd: repo,
  stdio: ["ignore", "pipe", "pipe"],
});

function waitForServer() {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const tick = async () => {
      try {
        const response = await fetch(`${root}/oo-game-try/teacher/teacher.js`);
        if (response.ok) {
          resolve();
          return;
        }
      } catch {
        /* not up yet */
      }
      if (Date.now() - started > 8000) reject(new Error("static server did not start"));
      else setTimeout(tick, 150);
    };
    tick();
  });
}

let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage();
  await page.emulateMedia({ reducedMotion: "reduce" });
  const balloon = [];
  page.on("response", (response) => {
    const url = response.url();
    if (url.includes("balloon-map.webp") || url.includes("world-map-loop.mp4")) {
      balloon.push(`${response.status()} ${url}`);
    }
  });
  await page.goto(`${root}/oo-game-try/?lang=en`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("[data-screen=title]", { timeout: 20000 });
  const source = await page.evaluate(() => window.OOTeacher && window.OOTeacher.source);
  if (source !== "oo-game-try-teacher") throw new Error(`teacher source ${source}`);
  const locked = await page.evaluate(() => !!(window.OOTeacher && window.OOTeacher.lock));
  if (locked) throw new Error("teacher lock should start off");

  await page.locator("[data-action=start]").click();
  const seen = [];
  let stamped = false;
  const deadline = Date.now() + 240000;
  while (Date.now() < deadline && !stamped) {
    if (await page.locator("[data-moment=wait]").count()) throw new Error("teacher wait blocked the next place");
    const map = page.locator(".oo-map");
    if (await map.count()) {
      const to = await map.getAttribute("data-oo-to");
      seen.push(`map:${to}`);
      if (to === "L03") {
        const l01 = await page.locator("[data-oo-stamp='L01']").count();
        const l02 = await page.locator("[data-oo-stamp='L02']").count();
        if (!l01 || !l02) throw new Error(`stamps missing L01=${l01} L02=${l02}`);
        stamped = true;
      }
      await page.locator("[data-oo-continue='1']").click();
      await page.waitForTimeout(40);
      continue;
    }
    const frame = page.frames().find((item) => /play\.html/.test(item.url()) && /id=L0[123]/.test(item.url()));
    if (frame) {
      const id = new URL(frame.url()).searchParams.get("id");
      seen.push(id);
      await frame.waitForSelector("#stage", { timeout: 15000 });
      await playLesson(frame, id);
      await page.waitForTimeout(40);
      continue;
    }
    const moment = page.locator("[data-moment]");
    if (await moment.count()) {
      const name = await moment.first().getAttribute("data-moment");
      seen.push(name);
      const skip = page.locator("[data-skip='1']");
      if (await skip.count()) await skip.click();
      await page.waitForTimeout(40);
      continue;
    }
    await page.waitForTimeout(80);
  }
  if (!stamped) throw new Error(`did not reach the L03 map. saw ${seen.join(" ")}`);
  if (!seen.includes("opening")) throw new Error(`opening did not play. saw ${seen.join(" ")}`);
  if (!seen.includes("L01") || !seen.includes("L02")) throw new Error(`lessons missing. saw ${seen.join(" ")}`);
  const missed = balloon.filter((line) => !line.startsWith("200 "));
  if (missed.length) throw new Error(`map media was not 200: ${missed.join(" | ")}`);
  if (!balloon.length) throw new Error("map did not request the balloon or the world loop");

  const teacherPage = await browser.newPage();
  await teacherPage.goto(`${root}/oo-game-try/?lang=en`, { waitUntil: "domcontentloaded" });
  await teacherPage.waitForSelector("[data-screen=title]");
  await teacherPage.locator("[data-action=teacher]").click();
  await teacherPage.locator("#oo-teacher-pass").fill("MRJ43");
  await teacherPage.locator("#oo-teacher-go").click();
  await teacherPage.locator("#oo-teacher-lesson").waitFor({ timeout: 10000 });
  await teacherPage.locator("#oo-teacher-lesson").selectOption("opening");
  await teacherPage.locator("#oo-teacher-goto").click();
  await teacherPage.waitForSelector("[data-screen=title]", { state: "detached", timeout: 10000 });
  const left = await teacherPage.locator("[data-moment], .oo-map").count();
  if (!left) throw new Error("Go to did not start a place");

  console.log("flow ok", seen.filter((item, index) => seen.indexOf(item) === index).join(" "));
  console.log("map media", balloon.join(" | "));
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
}
