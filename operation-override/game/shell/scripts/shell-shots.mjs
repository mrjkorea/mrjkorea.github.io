/**
 * Whole-game screenshots (lesson inside the game frame, ending typing line).
 *   OO_SITE=oo-game-try OO_INDEX=index.html node scripts/shell-shots.mjs <label> [outDir]
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { chromium } from "playwright-core";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../../../..");
const siteDir = process.env.OO_SITE || "oo-game-try";
const indexFile = process.env.OO_INDEX || "index.html";
const label = process.argv[2] || "after";
const outDir = process.argv[3] || "/workspace/oo-fix-notes/layout-1204/shots";
mkdirSync(outDir, { recursive: true });
const SIZES = { desktop: { width: 1280, height: 720 }, phone: { width: 390, height: 844 } };
const free = (n) => new Promise((res) => { const s = createServer(); s.once("error", () => res(false)); s.listen(n, "127.0.0.1", () => s.close(() => res(true))); });
let port = 0;
for (let i = 0; i < 40 && !port; i++) { const c = 8775 + Math.floor(Math.random() * 100); if (c !== 8790 && c !== 8791 && (await free(c))) port = c; }
const root = `http://127.0.0.1:${port}`;
const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: repo, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
async function routes(page) {
  await page.route(`${root}/**`, async (route) => {
    const url = new URL(route.request().url());
    const local = path.join(repo, decodeURIComponent(url.pathname));
    if (existsSync(local) || url.pathname.endsWith("/")) return route.continue();
    try { return route.fulfill({ response: await route.fetch({ url: `https://mrjkorea.github.io${url.pathname}` }) }); } catch { return route.continue(); }
  });
}
const rec = (lesson, stageIndex, itemIndex) => {
  const n = Number(lesson.slice(1));
  const done = ["opening"];
  for (let i = 1; i < n; i++) done.push("L" + String(i).padStart(2, "0"));
  for (let i = 1; i <= Math.floor((n - 1) / 4); i++) done.push("R" + String(i).padStart(2, "0")); // a review follows every 4th lesson
  return {
  version: 1, language: "en", soundOn: true, doneIds: done, finished: Object.fromEntries(done.map((d) => [d, true])), checked: {}, partReached: {},
  cursor: { id: lesson, part: "lesson" }, resume: { id: lesson, part: "lesson" },
  lessonPlay: { [lesson]: { stageIndex, itemIndex, keyIndex: 0, phase: "play", film: "", beat: "", fatherHeard: true, picturePrefix: "", completed: itemIndex, teaseIndex: 0, happyIndex: 0, upsetIndex: 0 } },
  lock: false, updatedAt: Date.now(),
  };
};
try {
  for (const [sizeName, viewport] of Object.entries(SIZES)) {
    for (const [name, lesson, st, it, wrong] of [["game-L01-lesson", "L01", 0, 2, false], ["game-L01-wrong-key", "L01", 0, 2, true], ["game-L20-pictures", "L20", 2, 1, false]]) {
      const page = await browser.newPage({ viewport });
      await page.addInitScript((r) => { try { sessionStorage.clear(); localStorage.clear(); localStorage.setItem("oo-game-try-progress-v1", JSON.stringify(r)); } catch {} }, rec(lesson, st, it));
      await routes(page);
      await page.goto(`${root}/${siteDir}/${indexFile}?lang=en`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("[data-screen=title]", { timeout: 30000 });
      await page.locator("[data-action=start]").click();
      const fe = await page.waitForSelector("iframe.lesson-frame", { timeout: 30000 });
      const fr = await fe.contentFrame();
      await fr.waitForFunction(() => document.getElementById("stage")?.dataset.phase === "play", null, { timeout: 30000 });
      await page.waitForTimeout(1200);
      if (wrong) { await fr.evaluate(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "x", bubbles: true }))); await page.waitForTimeout(600); }
      await page.screenshot({ path: path.join(outDir, `${label}-${name}-${sizeName}.jpg`), type: "jpeg", quality: 82 });
      await page.close();
    }
    // ending typing line
    const page = await browser.newPage({ viewport });
    await page.addInitScript(() => { try { sessionStorage.clear(); localStorage.clear(); } catch {} });
    await routes(page);
    await page.goto(`${root}/${siteDir}/${indexFile}?lang=en&part=ending`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("[data-screen=title]", { timeout: 30000 });
    await page.locator("[data-action=start]").click();
    const ok = await page.waitForSelector("[data-ending=type]:not([hidden])", { timeout: 170000 }).then(() => true).catch(() => false);
    if (ok) { await page.keyboard.press("x"); await page.waitForTimeout(500); }
    await page.screenshot({ path: path.join(outDir, `${label}-ending-typing-${sizeName}${ok ? "" : "-NOTREACHED"}.jpg`), type: "jpeg", quality: 82 });
    console.log("ending typing", sizeName, ok ? "reached" : "not reached");
    await page.close();
  }
} finally { await browser.close(); server.kill("SIGTERM"); }
console.log("shell shots done");
