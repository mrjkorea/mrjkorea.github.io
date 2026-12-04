/**
 * Layout screenshots for the typing screens (4 Dec 2026).
 *   OO_SITE=oo-game-try node scripts/layout-shots.mjs <label> [outDir]
 * Jumps straight to a stage with the saved-progress record (the same one that
 * resumes a student), so no key-by-key play is needed.
 * Sizes: desktop, tablet, phone portrait, phone landscape.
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
const label = process.argv[2] || "after";
const outDir = process.argv[3] || "/workspace/oo-fix-notes/layout-1204/shots";
mkdirSync(outDir, { recursive: true });

const SIZES = {
  desktop: { width: 1280, height: 720 },
  tablet: { width: 820, height: 1180 },
  phone: { width: 390, height: 844 },
  "phone-land": { width: 844, height: 390 },
};
// [name, lesson, stageIndex, itemIndex, keyIndex, wrongKey]
const PLACES = [
  ["L01-meet", "L01", 0, 2, 0, false],
  ["L01-wrong-key", "L01", 0, 2, 0, true],
  ["L12-practice", "L12", 1, 1, 0, false],
  ["L20-pictures", "L20", 2, 1, 0, false],
  ["L27-pictures-wrong", "L27", 3, 2, 0, true],
  ["L40-challenge", "L40", 4, 0, 0, false],
  ["R01-review", "R01", 0, 1, 0, false],
  ["R05-review-wrong", "R05", 1, 1, 0, true],
];
const ONLY = process.env.OO_ONLY ? process.env.OO_ONLY.split(",") : null;

function portFree(n) {
  return new Promise((resolve) => {
    const s = createServer();
    s.once("error", () => resolve(false));
    s.listen(n, "127.0.0.1", () => s.close(() => resolve(true)));
  });
}
let port = 0;
for (let i = 0; i < 40 && !port; i++) {
  const cand = 8775 + Math.floor(Math.random() * 100);
  if (cand === 8790 || cand === 8791) continue;
  if (await portFree(cand)) port = cand;
}
const root = `http://127.0.0.1:${port}`;
const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: repo, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });

async function attachRoutes(page) {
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
}

try {
  for (const [name, lesson, stageIndex, itemIndex, keyIndex, wrong] of PLACES) {
    if (ONLY && !ONLY.includes(name)) continue;
    for (const [sizeName, viewport] of Object.entries(SIZES)) {
      const record = {
        version: 1, language: "en", soundOn: true, doneIds: ["opening"], finished: { opening: true },
        checked: {}, partReached: {}, cursor: { id: lesson, part: "lesson" }, resume: { id: lesson, part: "lesson" },
        lessonPlay: { [lesson]: { stageIndex, itemIndex, keyIndex, phase: "play", film: "", beat: "", fatherHeard: true, picturePrefix: "", completed: itemIndex, teaseIndex: 0, happyIndex: 0, upsetIndex: 0 } },
        lock: false, updatedAt: Date.now(),
      };
      const page = await browser.newPage({ viewport });
      await page.addInitScript((r) => {
        try { sessionStorage.clear(); localStorage.clear(); localStorage.setItem("oo-game-try-progress-v1", JSON.stringify(r)); } catch {}
      }, record);
      await attachRoutes(page);
      await page.goto(`${root}/${siteDir}/lessons/play.html?id=${lesson}&embed=1&lang=en`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.getElementById("stage")?.dataset.phase === "play", null, { timeout: 25000 }).catch(() => {});
      await page.waitForTimeout(1500);
      if (wrong) {
        const info = await page.evaluate(() => {
          const now = document.querySelector(".ch.now, .chip.now, button.now, .choice.o");
          return { key: now?.getAttribute("data-key") || "", picture: !!document.querySelector(".choices") };
        });
        if (info.picture) {
          // wrong choice: press Enter when the answer is a letter, else "o"
          await page.keyboard.press("Enter");
        } else {
          await page.keyboard.press(info.key === "x" ? "z" : "x");
        }
        await page.waitForTimeout(600);
      }
      await page.screenshot({ path: path.join(outDir, `${label}-${name}-${sizeName}.jpg`), type: "jpeg", quality: 82 });
      await page.close();
    }
    console.log("shot", name);
  }
} finally {
  await browser.close();
  server.kill("SIGTERM");
}
console.log("layout shots done ->", outDir);
