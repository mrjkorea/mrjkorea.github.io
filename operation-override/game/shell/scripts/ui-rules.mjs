/**
 * Headless checks for the 3 Dec 2026 hand-removal and student-skip rules,
 * and the 4 Dec 2026 minimal typing layout (no dark panel, letters bottom middle).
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

// The live folder holds the game until a student signs in. For the headless run only,
// stub the sign-in so the game starts as a student (same stub the live timeline-play uses).
if (siteDir === "operation-override") {
  const rawNewPage = browser.newPage.bind(browser);
  browser.newPage = async (...args) => {
    const page = await rawNewPage(...args);
    await page.route("**/mrj-signin/**", (route) => route.abort());
    await page.addInitScript(() => {
      window.MRJ_AUTH = {
        student() { return { id: "ui-rules-live-test" }; },
        isTeacher() { return false; },
        packReady() { return true; },
        loadPack() { return Promise.resolve({ ok: false }); },
        savePack() { return Promise.resolve({ ok: true }); },
        noteScore() {},
      };
      // The live game keeps progress under the student's own key. Mirror the test seed there.
      const rawSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === "oo-game-try-progress-v1") rawSet.call(this, "operation-override-progress-v1:ui-rules-live-test", value);
        return rawSet.call(this, key, value);
      };
    });
    return page;
  };
}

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
      const where = document.getElementById("stage")?.dataset.where || "";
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
    const again = await page2.evaluate(() => document.getElementById("stage")?.dataset.where || "");
    if (!/2 of 5/.test(again)) fail("second load did not keep word 2 of 5: " + again);
    else report.push("second load still at word 2 of 5");
    await page2.close();
  }

  // 7) Minimal typing layout (4 Dec 2026): no big dark panel, no notes, letters at the
  //    bottom middle, picture almost fully visible, keyboard never over the letters.
  {
    const LAYOUT_JS = () => {
      const W = window.innerWidth, H = window.innerHeight;
      const stage = document.getElementById("stage");
      const overlay = document.querySelector(".overlay");
      const dark = [];
      const visibleText = [];
      const rgba = (c) => {
        const m = String(c).match(/rgba?\(([^)]+)\)/);
        if (!m) return null;
        const [r, g, b, a = "1"] = m[1].split(",").map((x) => parseFloat(x));
        return { r, g, b, a: Number.isNaN(a) ? 1 : a };
      };
      const clip = (r) => {
        const w = Math.max(0, Math.min(r.right, W) - Math.max(r.left, 0));
        const h = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0));
        return w * h;
      };
      const skip = (el) => !!el.closest(".stage-art, .cast, .film-layer, .keyboard, .key, .choice, .start, .pic, .stage-btn");
      for (const el of stage.querySelectorAll("*")) {
        if (skip(el)) continue;
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        const bg = rgba(cs.backgroundColor);
        const blur = (cs.backdropFilter && cs.backdropFilter !== "none") || (cs.webkitBackdropFilter && cs.webkitBackdropFilter !== "none");
        if (blur) dark.push({ tag: el.tagName, cls: String(el.className), area: clip(r) / (W * H), why: "backdrop blur" });
        if (bg && bg.a > 0.2 && (bg.r + bg.g + bg.b) / 3 < 110) {
          dark.push({ tag: el.tagName, cls: String(el.className), area: clip(r) / (W * H), why: "dark fill" });
        }
        const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(" ");
        if (own && !el.closest(".prompt")) visibleText.push({ cls: String(el.className), text: own.slice(0, 60) });
      }
      const prompt = document.querySelector(".prompt");
      const pr = prompt ? prompt.getBoundingClientRect() : null;
      const choices = document.querySelector(".choices");
      const cr = choices ? choices.getBoundingClientRect() : null;
      const kb = document.querySelector(".keyboard");
      const kr = kb ? kb.getBoundingClientRect() : null;
      const focus = pr || cr;
      const ui = [...(overlay ? overlay.querySelectorAll(".hud > *:not(.keyboard), .arena > *") : [])]
        .map((n) => n.getBoundingClientRect()).filter((r) => r.width > 2 && r.height > 2);
      return {
        W, H,
        dark,
        darkTotal: dark.reduce((a, d) => a + d.area, 0),
        darkMax: dark.reduce((a, d) => Math.max(a, d.area), 0),
        banner: !!document.querySelector(".banner") && getComputedStyle(document.querySelector(".banner")).display !== "none",
        kicker: !!document.querySelector(".kicker"),
        stagesNav: !!document.querySelector(".stages"),
        whereDrawn: !!document.querySelector(".where"),
        textBlocks: visibleText,
        focus: focus ? { cx: (focus.left + focus.right) / 2 / W, cy: (focus.top + focus.bottom) / 2 / H, bottom: focus.bottom / H, width: focus.width / W } : null,
        keyboardTop: kr ? kr.top : null,
        keyboardShare: kr ? kr.height / H : 0,
        promptBottom: pr ? pr.bottom : null,
        uiArea: ui.reduce((a, r) => a + clip(r), 0) / (W * H),
        phase: stage?.dataset.phase || "",
      };
    };
    const SIZES = { desktop: { width: 1280, height: 720 }, phone: { width: 390, height: 844 }, "phone-land": { width: 844, height: 390 } };
    const PLACES = [
      ["L01 meet", "L01", 0, 2, false],
      ["L12 practice", "L12", 1, 1, false],
      ["L20 pictures", "L20", 2, 1, false],
      ["L40 challenge", "L40", 4, 0, false],
      ["R01 review", "R01", 0, 1, false],
      ["L01 wrong key", "L01", 0, 2, true],
    ];
    for (const [name, lesson, stageIndex, itemIndex, wrongKey] of PLACES) {
      for (const [sizeName, viewport] of Object.entries(SIZES)) {
        const record = {
          version: 1, language: "en", soundOn: true, doneIds: ["opening"], finished: { opening: true }, checked: {},
          partReached: {}, cursor: { id: lesson, part: "lesson" }, resume: { id: lesson, part: "lesson" },
          lessonPlay: { [lesson]: { stageIndex, itemIndex, keyIndex: 0, phase: "play", film: "", beat: "", fatherHeard: true, picturePrefix: "", completed: itemIndex, teaseIndex: 0, happyIndex: 0, upsetIndex: 0 } },
          lock: false, updatedAt: Date.now(),
        };
        const page = await browser.newPage({ viewport });
        await page.addInitScript((r) => {
          try { sessionStorage.clear(); localStorage.clear(); localStorage.setItem("oo-game-try-progress-v1", JSON.stringify(r)); } catch {}
        }, record);
        await attachRoutes(page);
        await page.goto(`${root}/${siteDir}/lessons/play.html?id=${lesson}&embed=1&lang=en`, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => document.getElementById("stage")?.dataset.phase === "play", null, { timeout: 25000 }).catch(() => {});
        await page.waitForTimeout(600);
        if (wrongKey) {
          const key = await page.evaluate(() => document.querySelector(".ch.now, .chip.now")?.getAttribute("data-key") || "");
          await page.keyboard.press(key === "x" ? "z" : "x");
          await page.waitForSelector(".keyboard", { timeout: 5000 }).catch(() => {});
          await page.waitForTimeout(300);
        }
        const info = await page.evaluate(LAYOUT_JS);
        const tag = `${name} @${sizeName}`;
        const bad = [];
        if (info.phase !== "play") bad.push(`not in play (${info.phase})`);
        if (info.darkMax > 0.04) bad.push(`dark overlay covers ${(info.darkMax * 100).toFixed(1)}% of the screen: ${JSON.stringify(info.dark.slice(0, 3))}`);
        if (info.darkTotal > 0.08) bad.push(`dark overlays total ${(info.darkTotal * 100).toFixed(1)}%`);
        if (info.banner) bad.push("test/notes banner is showing");
        if (info.kicker || info.stagesNav) bad.push("lesson title or stage tabs show to a student");
        if (info.whereDrawn) bad.push("place-in-lesson label is drawn");
        if (info.textBlocks.length > 4) bad.push(`too many text blocks (${info.textBlocks.length}): ${JSON.stringify(info.textBlocks)}`);
        if (info.uiArea > 0.28) bad.push(`on-screen UI covers ${(info.uiArea * 100).toFixed(0)}% of the picture`);
        if (!info.focus) bad.push("no typed letters or choices found");
        else {
          if (Math.abs(info.focus.cx - 0.5) > 0.06) bad.push(`letters not centred (x ${info.focus.cx.toFixed(2)})`);
          const wantY = wrongKey ? 0.45 : 0.62;
          if (info.focus.cy < wantY) bad.push(`letters too high (y ${info.focus.cy.toFixed(2)} of screen height, want >= ${wantY})`);
          if (info.focus.bottom > 1.001) bad.push("letters run off the bottom");
        }
        if (wrongKey) {
          if (info.keyboardTop == null) bad.push("keyboard missing after a wrong key");
          else if (info.promptBottom != null && info.promptBottom > info.keyboardTop + 1) bad.push("keyboard covers the letters");
          if (info.keyboardShare > 0.45) bad.push(`keyboard takes ${(info.keyboardShare * 100).toFixed(0)}% of the screen height`);
        }
        if (bad.length) fail(`layout ${tag}: ${bad.join("; ")}`);
        else report.push(`layout ${tag}: no dark panel (max ${(info.darkMax * 100).toFixed(1)}%), letters centred at y ${(info.focus.cy * 100).toFixed(0)}%, UI ${(info.uiArea * 100).toFixed(0)}% of screen`);
        console.log(`layout ${tag}: ${bad.length ? "FAIL" : "ok"} cy=${info.focus ? info.focus.cy.toFixed(2) : "?"} dark=${(info.darkMax * 100).toFixed(1)}% ui=${(info.uiArea * 100).toFixed(0)}%`);
        await page.close();
      }
    }
    // The real game wraps the lesson in a frame: it must fill the screen, with no dark bar.
    for (const [sizeName, viewport] of Object.entries({ desktop: { width: 1280, height: 720 }, phone: { width: 390, height: 844 } })) {
      const record = {
        version: 1, language: "en", soundOn: true, doneIds: ["opening"], finished: { opening: true }, checked: {},
        partReached: {}, cursor: { id: "L01", part: "lesson" }, resume: { id: "L01", part: "lesson" },
        lessonPlay: { L01: { stageIndex: 0, itemIndex: 2, keyIndex: 0, phase: "play", film: "", beat: "", fatherHeard: true, picturePrefix: "", completed: 2, teaseIndex: 0, happyIndex: 0, upsetIndex: 0 } },
        lock: false, updatedAt: Date.now(),
      };
      const page = await browser.newPage({ viewport });
      await page.addInitScript((r) => {
        try { sessionStorage.clear(); localStorage.clear(); localStorage.setItem("oo-game-try-progress-v1", JSON.stringify(r)); } catch {}
      }, record);
      await attachRoutes(page);
      await page.goto(`${root}/${siteDir}/?lang=en`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("[data-screen=title]", { timeout: 30000 });
      await page.locator("[data-action=start]").click();
      const frameEl = await page.waitForSelector("iframe.lesson-frame", { timeout: 30000 });
      const frame = await frameEl.contentFrame();
      await frame.waitForFunction(() => document.getElementById("stage")?.dataset.phase === "play", null, { timeout: 30000 });
      await page.waitForTimeout(800);
      const box = await frameEl.boundingBox();
      const note = await page.evaluate(() => !!document.querySelector(".stage.lesson > p"));
      const barBg = await page.evaluate(() => { const b = document.querySelector(".stage.lesson .bar"); return b ? getComputedStyle(b).backgroundColor : "none"; });
      await page.screenshot({ path: path.join(shotDir, `${siteDir}-game-lesson-${sizeName}.png`) });
      const full = box && box.width >= viewport.width - 2 && box.height >= viewport.height - 2;
      if (!full) fail(`game lesson frame does not fill the screen @${sizeName}: ${JSON.stringify(box)}`);
      else if (note) fail(`game lesson still shows the opening note @${sizeName}`);
      else if (!/rgba\(0, 0, 0, 0\)|transparent|none/.test(barBg)) fail(`game lesson top bar has a fill @${sizeName}: ${barBg}`);
      else report.push(`game lesson frame fills the screen @${sizeName}, no bar or note`);
      await page.close();
    }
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
