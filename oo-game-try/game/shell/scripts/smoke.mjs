import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { chromium } from "playwright-core";

const here = path.dirname(fileURLToPath(import.meta.url));

function findRepo() {
  const seeds = [process.env.OO_PAGES_REPO, here].filter(Boolean);
  for (const seed of seeds) {
    let dir = path.resolve(seed);
    for (let step = 0; step < 8; step += 1) {
      if (existsSync(path.join(dir, "oo-game-try", "index.html")) && existsSync(path.join(dir, "operation-override"))) return dir;
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  throw new Error("Could not find the Pages repo that contains oo-game-try and operation-override");
}

const repo = findRepo();
const port = 8765;
const root = `http://127.0.0.1:${port}`;

const allowed404 = (url) => {
  const pathName = new URL(url).pathname;
  if (pathName.endsWith("/favicon.ico")) return true;
  if (pathName.endsWith("/lessons/play.html")) return true;
  if (pathName.endsWith("/teacher/teacher.js")) return true;
  if (pathName.endsWith("/map/map.js")) return true;
  if (pathName.endsWith(".mp4")) return true;
  return false;
};

const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
  cwd: repo,
  stdio: ["ignore", "pipe", "pipe"],
});

function waitForServer() {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const tick = async () => {
      try {
        const response = await fetch(`${root}/oo-game-try/`);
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

const bad = [];
const allowedSeen = [];
let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage();
  page.on("response", (response) => {
    if (response.status() !== 404) return;
    if (response.frame() !== page.mainFrame()) return;
    if (allowed404(response.url())) allowedSeen.push(response.url());
    else bad.push(response.url());
  });
  page.on("pageerror", (error) => {
    bad.push(`pageerror:${error.message}`);
  });
  await page.goto(`${root}/oo-game-try/?lang=en`, { waitUntil: "domcontentloaded" });
  await page.locator("[data-screen='title']").waitFor({ timeout: 15000 });
  const banner = await page.locator("[data-testid='test-banner']").innerText();
  if (!banner.includes("TEST") || !banner.includes("not the finished game") || !banner.includes("CC BY-NC")) {
    throw new Error(`Title banner is missing the test notice: ${banner}`);
  }
  if (await page.getByText("Time left").count()) throw new Error("A countdown is on the title page");
  await page.locator("[data-action='start']").click();
  for (let step = 0; step < 8; step += 1) {
    if (await page.locator("[data-lesson='L01']").count()) break;
    const moment = await page.locator("[data-moment]").first().getAttribute("data-moment");
    await page.locator("[data-skip='1']").click({ timeout: 10000 });
    await page.waitForFunction((previous) => {
      const node = document.querySelector("[data-lesson='L01']");
      if (node) return true;
      const current = document.querySelector("[data-moment]");
      return current && current.getAttribute("data-moment") !== previous;
    }, moment, { timeout: 10000 });
  }
  const frame = page.locator("[data-lesson='L01'] iframe");
  await frame.waitFor({ timeout: 10000 });
  const src = await frame.getAttribute("src");
  if (!src || !src.includes("id=L01") || !src.includes("oo-lessons-try/play.html")) {
    throw new Error(`Lesson iframe did not fall back to the published player: ${src}`);
  }
  await page.waitForTimeout(800);
  if (await page.getByText("Time left").count()) throw new Error("A countdown appeared during L01");
  if (bad.length) {
    console.error(bad.join("\n"));
    throw new Error(`${bad.length} unexpected 404s or page errors`);
  }
  console.log("smoke ok", src);
  if (allowedSeen.length) console.log("allowed 404s:\n" + [...new Set(allowedSeen)].join("\n"));
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
}
