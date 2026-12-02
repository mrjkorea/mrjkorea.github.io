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
  const parsed = new URL(url);
  const pathName = parsed.pathname;
  // map.js asks for media with a relative path. Those files live on the media host, not in this repo.
  if (parsed.hostname === "127.0.0.1" && pathName.startsWith("/operation-override-media/")) return true;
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
  for (let step = 0; step < 12; step += 1) {
    if (await page.locator("[data-lesson='L01']").count()) break;
    const skip = page.locator("[data-skip='1']");
    const cont = page.locator("[data-oo-continue='1']");
    if (await skip.count()) {
      const moment = await page.locator("[data-moment]").first().getAttribute("data-moment");
      await skip.click();
      await page.waitForFunction((previous) => {
        if (document.querySelector("[data-lesson='L01']")) return true;
        const current = document.querySelector("[data-moment]");
        return (current ? current.getAttribute("data-moment") : "") !== previous;
      }, moment ?? "", { timeout: 15000 });
    } else if (await cont.count()) {
      await cont.click();
      await page.waitForFunction(() => {
        if (document.querySelector("[data-lesson='L01']")) return true;
        return !document.querySelector("[data-oo-continue='1']");
      }, null, { timeout: 15000 });
    } else {
      await page.waitForTimeout(400);
    }
  }
  const frame = page.locator("[data-lesson='L01'] iframe");
  await frame.waitFor({ timeout: 10000 });
  const src = await frame.getAttribute("src");
  if (!src || !src.includes("id=L01") || !src.includes("play.html")) {
    throw new Error(`Lesson iframe did not open a player: ${src}`);
  }
  await page.waitForTimeout(800);
  if (await page.getByText("Time left").count()) throw new Error("A countdown appeared during L01");

  const ending = await browser.newPage();
  ending.on("response", (response) => {
    if (response.status() !== 404) return;
    if (response.frame() !== ending.mainFrame()) return;
    if (allowed404(response.url())) allowedSeen.push(response.url());
    else bad.push(response.url());
  });
  ending.on("pageerror", (error) => {
    bad.push(`pageerror:${error.message}`);
  });
  const endingResponse = await ending.goto(`${root}/oo-game-try/ending`, { waitUntil: "domcontentloaded" });
  if (!endingResponse || endingResponse.status() === 404) throw new Error("The ending page is a 404");
  await ending.waitForURL(/part=ending/, { timeout: 10000 });
  await ending.locator("[data-screen='title'], button").first().waitFor({ timeout: 15000 });
  const english = ending.locator("button", { hasText: /^English$/ });
  if (await english.count()) await english.click();
  await ending.locator("[data-screen='title']").waitFor({ timeout: 15000 });
  await ending.locator("[data-action='start']").click();
  const film = ending.locator("[data-ending='film']");
  await film.waitFor({ timeout: 10000 });
  const filmSrc = await film.getAttribute("src");
  if (!filmSrc || !filmSrc.includes("ending-v2/ending-film.mp4")) {
    throw new Error(`Ending film is not ending-v2: ${filmSrc}`);
  }
  await ending.waitForFunction(() => {
    const video = document.querySelector("video[data-ending='film']");
    return video && video.readyState >= 1 && !video.error;
  }, null, { timeout: 30000 });
  await ending.evaluate(() => {
    const video = document.querySelector("video[data-ending='film']");
    video.currentTime = 41.2;
    return video.play();
  });
  await ending.locator("[data-ending='type']").waitFor({ state: "visible", timeout: 20000 });
  const timer = await ending.locator("[data-moment='ending']").getAttribute("data-timer");
  if (timer !== "0") throw new Error(`Ending still has a timer: ${timer}`);
  if (await ending.getByText("sixty", { exact: false }).count()) throw new Error("The ending still says sixty");
  if (await ending.getByText("Time left").count()) throw new Error("A countdown appeared on the ending");
  const master = await ending.locator("[data-master]").getAttribute("data-master");
  await ending.keyboard.press("x");
  const afterWrong = await ending.locator("[data-typed]").getAttribute("data-typed");
  if (afterWrong) throw new Error(`A wrong letter was accepted: ${afterWrong}`);
  await ending.keyboard.type(master, { delay: 5 });
  await ending.waitForFunction(() => {
    const card = document.querySelector("[data-ending='type']");
    return !card || card.hidden;
  }, null, { timeout: 10000 });

  if (bad.length) {
    console.error(bad.join("\n"));
    throw new Error(`${bad.length} unexpected 404s or page errors`);
  }
  console.log("smoke ok", src);
  console.log("ending ok", filmSrc);
  if (allowedSeen.length) console.log("allowed 404s:\n" + [...new Set(allowedSeen)].join("\n"));
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
}
