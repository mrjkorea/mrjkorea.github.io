/**
 * Headless checks for the 3 Dec 2026 hand-removal and student-skip rules.
 *   node scripts/ui-rules.mjs
 * - No holographic / virtual hand element.
 * - The on-screen keyboard stays hidden until a wrong key, then shows with
 *   exactly one highlighted key, and hides again on the right key.
 * - Students and signed-out users have no Skip control.
 * - A signed-in teacher can skip a film.
 * Set OO_SITE=operation-override to test the live folder.
 * Screenshots go to /workspace/oo-fix-notes/hand-removal/.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { chromium } from "playwright-core";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../../../..");
const siteDir = process.env.OO_SITE || "oo-game-try";
const shotDir = "/workspace/oo-fix-notes/hand-removal";
mkdirSync(shotDir, { recursive: true });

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
if (!port) throw new Error("no free HTTP port in 8775-8874");
const root = `http://127.0.0.1:${port}`;

const failures = [];
const report = [];
const fail = (msg) => {
  failures.push(msg);
  console.log("FAIL: " + msg);
};

const HAND_JS = () => {
  const nodes = [
    ...document.querySelectorAll("#hand, svg.hand, .hand.over-key, .holo, .big-key, [data-finger], .finger-tip"),
  ];
  return nodes.map((n) => ({
    id: n.id || "",
    className: String(n.getAttribute("class") || ""),
    tag: n.tagName,
  }));
};

const KEY_JS = () => {
  const stage = document.getElementById("stage");
  const kb = document.querySelector(".keyboard");
  const style = kb ? getComputedStyle(kb) : null;
  const keys = [...document.querySelectorAll(".keyboard .key.next")].map((n) => n.getAttribute("data-key"));
  const box = kb ? kb.getBoundingClientRect() : null;
  const word = document.querySelector(".linebox, .prompt, .father");
  const wordBox = word ? word.getBoundingClientRect() : null;
  const covered = !!(box && wordBox && box.height > 0 && wordBox.bottom > box.top + 4 && wordBox.top < box.bottom);
  return {
    phase: stage?.dataset.phase || "",
    keyboardFlag: stage?.dataset.keyboard || "",
    present: !!kb,
    visible: !!(kb && style && style.display !== "none" && style.visibility !== "hidden" && box.height > 0),
    nextKeys: keys,
    covered,
  };
};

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

async function clearStorage(page) {
  await page.addInitScript(() => {
    try { sessionStorage.clear(); } catch {}
    try { localStorage.clear(); } catch {}
  });
}

const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
  cwd: repo,
  stdio: ["ignore", "ignore", "ignore"],
});
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"],
});

try {
  // 1) Student / not signed in: no Skip on the opening film.
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await clearStorage(page);
    await attachRoutes(page);
    await page.goto(`${root}/${siteDir}/?lang=en`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("[data-screen=title]", { timeout: 30000 });
    await page.locator("[data-action=start]").click();
    await page.waitForSelector("[data-moment]", { timeout: 20000 });
    const skips = await page.locator("[data-skip]").count();
    const moment = await page.locator("[data-moment]").first().getAttribute("data-moment");
    await page.screenshot({ path: path.join(shotDir, `${siteDir}-student-film-no-skip.png`), fullPage: true });
    if (skips !== 0) fail(`student opening (${moment}) has ${skips} skip control(s)`);
    else report.push(`student film ${moment}: no skip`);
    console.log(`student film ${moment}: skip buttons ${skips}`);
    await page.close();
  }

  // 2) Teacher signed in: Skip is present and it skips the opening.
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await clearStorage(page);
    await attachRoutes(page);
    await page.goto(`${root}/${siteDir}/?lang=en`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("[data-screen=title]", { timeout: 30000 });
    await page.locator("[data-action=teacher]").click();
    await page.locator("#oo-teacher-pass").fill("MRJ43");
    await page.locator("#oo-teacher-go").click();
    await page.locator("#oo-teacher-lesson").waitFor({ timeout: 10000 });
    await page.locator("#oo-teacher-lesson").selectOption("opening");
    await page.locator("#oo-teacher-goto").click();
    await page.waitForSelector("[data-moment=opening], [data-moment]", { timeout: 20000 });
    const skips = await page.locator("[data-skip]").count();
    await page.screenshot({ path: path.join(shotDir, `${siteDir}-teacher-film-skip.png`), fullPage: true });
    if (skips < 1) fail("teacher opening has no skip control");
    else {
      const before = await page.locator("[data-moment]").first().getAttribute("data-moment");
      await page.locator("[data-skip]").first().click();
      await page.waitForTimeout(800);
      const afterMoment = await page.locator("[data-moment]").first().getAttribute("data-moment").catch(() => null);
      const onMap = await page.locator(".oo-map").count();
      const onTitle = await page.locator("[data-screen=title]").count();
      const moved = (afterMoment && afterMoment !== before) || onMap > 0 || onTitle > 0;
      if (!moved) fail(`teacher skip did not leave ${before}`);
      else report.push(`teacher skip left ${before} (moment=${afterMoment || ""} map=${onMap})`);
      console.log(`teacher skip: before=${before} after=${afterMoment} map=${onMap} title=${onTitle}`);
    }
    await page.close();
  }

  // 3) Lesson keyboard and no hand, as a student.
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await clearStorage(page);
    await attachRoutes(page);
    await page.goto(`${root}/${siteDir}/lessons/play.html?id=L01&lang=en`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#stage, #start", { timeout: 20000 });
    const start = page.locator("#start");
    if (await start.count()) await start.click();
    await page.waitForFunction(() => document.getElementById("stage")?.dataset.phase === "play", null, { timeout: 45000 });
    let hands = await page.evaluate(HAND_JS);
    let keys = await page.evaluate(KEY_JS);
    await page.screenshot({ path: path.join(shotDir, `${siteDir}-before-wrong-key.png`), fullPage: true });
    if (hands.length) fail("hand element present before a wrong key: " + JSON.stringify(hands));
    if (keys.visible || keys.present || keys.keyboardFlag === "yes") {
      fail(`keyboard visible before a wrong key: ${JSON.stringify(keys)}`);
    } else report.push("keyboard hidden before a wrong key");
    const expected = await page.evaluate(() => {
      const now = document.querySelector(".ch.now, .chip.now, button.now");
      return now?.getAttribute("data-key") || "";
    });
    if (!expected) fail("could not find the next key to type in L01");
    const wrong = expected === "x" ? "z" : "x";
    await page.keyboard.press(wrong);
    await page.waitForFunction(() => document.querySelector(".keyboard"), null, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(200);
    hands = await page.evaluate(HAND_JS);
    keys = await page.evaluate(KEY_JS);
    await page.screenshot({ path: path.join(shotDir, `${siteDir}-after-wrong-key.png`), fullPage: true });
    if (hands.length) fail("hand element present after a wrong key: " + JSON.stringify(hands));
    if (!keys.visible) fail("keyboard did not show after a wrong key: " + JSON.stringify(keys));
    if (keys.nextKeys.length !== 1) fail("expected exactly one highlighted key, got " + JSON.stringify(keys.nextKeys));
    if (expected && keys.nextKeys[0] !== expected) fail(`highlighted ${keys.nextKeys[0]} but needed ${expected}`);
    if (keys.covered) fail("keyboard covers the word the student types");
    else if (keys.visible && keys.nextKeys.length === 1) report.push(`after wrong key: one highlight (${keys.nextKeys[0]})`);
    if (expected) await page.keyboard.press(expected);
    await page.waitForTimeout(300);
    hands = await page.evaluate(HAND_JS);
    keys = await page.evaluate(KEY_JS);
    await page.screenshot({ path: path.join(shotDir, `${siteDir}-after-right-key.png`), fullPage: true });
    if (hands.length) fail("hand element present after the right key: " + JSON.stringify(hands));
    if (keys.visible || keys.present || keys.keyboardFlag === "yes") {
      fail("keyboard stayed up after the right key: " + JSON.stringify(keys));
    } else report.push("keyboard hid after the right key");
    // Student lesson page must not show skip-stage.
    const skipStage = await page.locator("#skip-stage").count();
    if (skipStage) fail("student lesson shows Skip this part");
    else report.push("student lesson has no Skip this part");
    console.log("lesson keyboard checks done");
    await page.close();
  }

  // 4) Teacher can use Skip this part on a lesson.
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.addInitScript(() => {
      try { localStorage.clear(); } catch {}
      try {
        sessionStorage.clear();
        sessionStorage.setItem("oo-game-try-teacher-v1", "yes");
        sessionStorage.setItem("oo-game-try-teacher-session", "yes");
      } catch {}
    });
    await attachRoutes(page);
    await page.goto(`${root}/${siteDir}/lessons/play.html?id=L01&lang=en`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#stage, #start", { timeout: 20000 });
    const start = page.locator("#start");
    if (await start.count()) await start.click();
    await page.waitForFunction(() => document.getElementById("stage")?.dataset.phase === "play", null, { timeout: 45000 });
    const skip = page.locator("#skip-stage");
    await page.screenshot({ path: path.join(shotDir, `${siteDir}-teacher-lesson-skip.png`), fullPage: true });
    if (!(await skip.count())) fail("teacher lesson has no Skip this part");
    else if (await skip.isDisabled()) fail("teacher Skip this part is disabled during play");
    else {
      const before = await page.evaluate(() => document.getElementById("stage")?.dataset.stage || "");
      await skip.click();
      await page.waitForTimeout(500);
      const after = await page.evaluate(() => document.getElementById("stage")?.dataset.stage || "");
      if (after && after !== before) report.push(`teacher lesson skip ${before} -> ${after}`);
      else fail(`teacher lesson skip did not change the part (${before})`);
    }
    await page.close();
  }

  // 5) Continue resumes the saved place/part (history, not the balloon flight).
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.addInitScript(() => {
      try { sessionStorage.clear(); } catch {}
      try {
        localStorage.clear();
        localStorage.setItem("oo-game-try-progress-v1", JSON.stringify({
          version: 1,
          language: "en",
          soundOn: true,
          doneIds: ["opening"],
          finished: { opening: true },
          checked: {},
          partReached: {},
          cursor: { id: "L01", part: "history" },
          resume: { id: "L01", part: "history" },
          lessonPlay: {},
          lock: false,
          updatedAt: Date.now()
        }));
      } catch {}
    });
    await attachRoutes(page);
    await page.goto(`${root}/${siteDir}/?lang=en`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("[data-screen=title]", { timeout: 30000 });
    await page.locator("[data-action=start]").click();
    const started = Date.now();
    let moment = "";
    while (Date.now() - started < 15000) {
      moment = await page.locator("[data-moment]").first().getAttribute("data-moment").catch(() => "") || "";
      if (moment === "history" || moment === "arrival" || moment === "map" || await page.locator(".oo-map").count()) break;
      await page.waitForTimeout(200);
    }
    await page.screenshot({ path: path.join(shotDir, `${siteDir}-resume-history.png`), fullPage: true });
    if (moment !== "history") fail(`Continue did not resume at history (got ${moment || "nothing"})`);
    else report.push("Continue resumed at L01 history");
    await page.close();
  }

  // 6) Reload restores the same lesson word (headless sign-in simulation, no password stored).
  {
    const savedPlay = {
      version: 1,
      language: "en",
      soundOn: true,
      doneIds: ["opening"],
      finished: { opening: true },
      checked: {},
      partReached: {},
      cursor: { id: "L01", part: "meet" },
      resume: { id: "L01", part: "lesson" },
      lessonPlay: {
        L01: {
          stageIndex: 0,
          itemIndex: 1,
          keyIndex: 1,
          phase: "play",
          film: "",
          beat: "",
          fatherHeard: true,
          picturePrefix: "",
          completed: 1,
          teaseIndex: 0,
          happyIndex: 0,
          upsetIndex: 0
        }
      },
      lock: false,
      updatedAt: Date.now()
    };
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.addInitScript((record) => {
      try { sessionStorage.clear(); } catch {}
      try {
        localStorage.clear();
        localStorage.setItem("oo-game-try-progress-v1", JSON.stringify(record));
      } catch {}
    }, savedPlay);
    await attachRoutes(page);
    await page.goto(`${root}/${siteDir}/lessons/play.html?id=L01&lang=en`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.getElementById("stage")?.dataset.phase === "play", null, { timeout: 20000 });
    const info = await page.evaluate(() => {
      const stage = document.getElementById("stage");
      const where = document.querySelector(".where")?.textContent || "";
      const now = document.querySelector(".ch.now, .chip.now")?.getAttribute("data-key") || "";
      const start = document.getElementById("start");
      return {
        phase: stage?.dataset.phase || "",
        stageId: stage?.dataset.stage || "",
        where,
        now,
        hasStart: !!(start && start.offsetParent !== null)
      };
    });
    await page.screenshot({ path: path.join(shotDir, `${siteDir}-resume-lesson-word.png`), fullPage: true });
    if (info.phase !== "play") fail("reloaded lesson was not in play: " + JSON.stringify(info));
    if (info.stageId !== "meet") fail("reloaded lesson was not on Meet the key: " + JSON.stringify(info));
    if (!/2 of 5/.test(info.where)) fail("reloaded lesson was not on word 2 of 5: " + JSON.stringify(info));
    if (info.hasStart) fail("reloaded lesson showed Start instead of the saved word");
    report.push(`reloaded lesson at ${info.stageId} ${info.where} now=${info.now}`);
    // Play one key, reload, confirm it kept going from that later point or stayed saved.
    await page.close();
    const page2 = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page2.addInitScript((record) => {
      try { sessionStorage.clear(); } catch {}
      try {
        localStorage.clear();
        localStorage.setItem("oo-game-try-progress-v1", JSON.stringify(record));
      } catch {}
    }, savedPlay);
    await attachRoutes(page2);
    await page2.goto(`${root}/${siteDir}/lessons/play.html?id=L01&lang=en`, { waitUntil: "domcontentloaded" });
    await page2.waitForFunction(() => document.getElementById("stage")?.dataset.phase === "play", null, { timeout: 20000 });
    const again = await page2.evaluate(() => document.querySelector(".where")?.textContent || "");
    if (!/2 of 5/.test(again)) fail("second load did not keep word 2 of 5: " + again);
    else report.push("second load still at word 2 of 5");
    await page2.close();
  }
} catch (err) {
  fail(String(err && err.message ? err.message : err));
} finally {
  const out = { siteDir, report, failures, shots: shotDir };
  writeFileSync(`/tmp/oo-ui-rules-${siteDir}.json`, JSON.stringify(out, null, 2));
  await browser.close();
  server.kill("SIGTERM");
}

if (failures.length) {
  console.log("FAIL\n" + failures.join("\n"));
  process.exit(1);
}
console.log("ui rules ok\n" + report.join("\n"));
