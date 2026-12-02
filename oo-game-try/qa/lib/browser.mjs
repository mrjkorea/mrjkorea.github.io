import fs from "node:fs";
import path from "node:path";

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "/opt/google/chrome/chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/google-chrome",
].filter(Boolean);

function chromeExecutable() {
  return CHROME_CANDIDATES.find((file) => fs.existsSync(file)) || "";
}
import { LANGS, pendingReason, urlMatchesNullSlot } from "./rules.mjs";
import { runShellChecks } from "./shell.mjs";

const FLOW = ["opening", "map", "arrival", "greeting", "friend", "history", "lesson", "key-won", "l02"];

function result(id, status, detail, extra) {
  return { id, status, detail, ...extra };
}

async function readSnap(page) {
  return page.evaluate(() => {
    const attr = (el) => {
      if (!el || !el.dataset) return "";
      return el.dataset.ooScene || el.dataset.scene || "";
    };
    const marked = document.querySelector("[data-oo-scene], [data-scene]");
    const scene = attr(document.body) || attr(document.documentElement) || attr(marked);
    const placeEl = document.querySelector("[data-oo-place]");
    const place = (document.body && document.body.dataset.ooPlace) || (placeEl ? placeEl.getAttribute("data-oo-place") : "") || "";
    const mediaEl = document.querySelector("[data-oo-media], video, img");
    let media = "";
    if (mediaEl) {
      media = mediaEl.getAttribute("data-oo-media") || mediaEl.tagName.toLowerCase();
    }
    const iframe = document.querySelector("iframe");
    const text = (document.body && document.body.innerText ? document.body.innerText : "").replace(/\s+/g, " ").slice(0, 1500);
    const dir = document.documentElement.getAttribute("dir") || "";
    const lang = document.documentElement.getAttribute("lang") || "";
    return {
      title: document.title || "",
      scene,
      place,
      media,
      text,
      dir,
      lang,
      iframe: iframe ? iframe.getAttribute("src") || "" : "",
    };
  });
}

function normalizeScene(snap) {
  const raw = `${snap.scene} ${snap.place}`.toLowerCase();
  if (/l02|02-amsterdam|amsterdam/.test(raw) && /arriv|l02/.test(raw)) return "l02";
  if (/key-?won|magnet/.test(raw)) return "key-won";
  if (/opening|intro/.test(raw)) return "opening";
  if (/map|flight|balloon|travel/.test(raw)) return "map";
  if (/arriv/.test(raw)) return "arrival";
  if (/greet|welcome/.test(raw)) return "greeting";
  if (/friend|our key/.test(raw)) return "friend";
  if (/history/.test(raw)) return "history";
  if (/lesson/.test(raw) || /play\.html/.test(snap.iframe || "")) return "lesson";
  if (/ending|final/.test(raw)) return "ending";
  if (/review|\br01\b/.test(raw)) return "review";
  return snap.scene || "";
}

async function clickNext(page) {
  const clicked = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll("button, a, [data-oo-next]")];
    const node = nodes.find((el) => {
      if (el.hidden || el.disabled) return false;
      if (el.hasAttribute("data-oo-next")) return true;
      const label = (el.textContent || "").trim();
      return /^(next|continue)$/i.test(label);
    });
    if (!node) return false;
    node.click();
    return true;
  });
  return clicked;
}

async function driveFlow(page, budgetMs, stopAtLesson) {
  const seen = [];
  const start = Date.now();
  let last = "";
  while (Date.now() - start < budgetMs) {
    const snap = await readSnap(page);
    const scene = normalizeScene(snap);
    if (scene && scene !== last) {
      seen.push({ ...snap, scene });
      last = scene;
    }
    if (seen.some((item) => item.scene === "l02")) break;
    if (stopAtLesson && scene === "lesson") break;
    const moved = await clickNext(page);
    await page.waitForTimeout(moved ? 120 : 200);
  }
  return seen;
}

async function lessonFrame(page, id) {
  const start = Date.now();
  while (Date.now() - start < 5000) {
    const handle = page.frames().find((frame) => {
      if (!/play\.html/.test(frame.url())) return false;
      if (id && !frame.url().includes(`id=${id}`)) return false;
      return true;
    });
    if (handle) return handle;
    await page.waitForTimeout(50);
  }
  return null;
}

async function playStageOne(page) {
  const frame = await lessonFrame(page, "L01");
  if (!frame) return { ok: false, detail: "NOT FOUND: embedded lessons/play.html iframe" };
  const start = frame.locator("#start, button:has-text('Start the lesson')");
  if (await start.count()) {
    await start.first().click();
    await page.waitForTimeout(200);
  }
  await frame.waitForSelector("#stage, [data-stage]", { timeout: 4000 }).catch(() => {});
  const before = await frame.evaluate(() => {
    const stage = document.querySelector("#stage");
    return {
      stage: stage ? stage.dataset.stage || "" : "",
      phase: stage ? stage.dataset.phase || "" : "",
      text: (document.body.innerText || "").slice(0, 500),
      keys: [...document.querySelectorAll("[data-key]")].map((el) => el.getAttribute("data-key")),
    };
  });
  await frame.evaluate(() => {
    document.body.tabIndex = 0;
    document.body.focus();
  });
  await page.keyboard.press("a");
  await page.waitForTimeout(80);
  const afterWrong = await frame.evaluate(() => ({
    progress: (document.querySelector("#stage") || {}).dataset ? document.querySelector("#stage").dataset.progress || "" : "",
    text: document.body.innerText.slice(0, 800),
    bad: !!document.querySelector(".msg.bad, [data-oo-rejected]"),
    doneA: !!document.querySelector(".ch.done, [data-oo-accepted='a']"),
  }));
  const fButton = frame.locator("button[data-key='f']").first();
  if (await fButton.count()) await fButton.click();
  else await page.keyboard.press("f");
  await page.waitForTimeout(80);
  const afterF = await frame.evaluate(() => document.body.innerText.slice(0, 800));
  const spaceButton = frame.locator("button[data-key=' ']").first();
  if (await spaceButton.count()) await spaceButton.click();
  else await page.keyboard.press("Space");
  await page.waitForTimeout(80);
  const afterSpace = await frame.evaluate(() => ({
    text: document.body.innerText.slice(0, 800),
    shift: !!document.querySelector("[data-key='Shift'], .chip"),
    question: [...document.querySelectorAll("[data-key], .chip, .ch")].some((el) => (el.getAttribute("data-key") || el.textContent || "").trim() === "?"),
    shiftKey: !!document.querySelector("[data-key='Shift']"),
  }));
  const wrongRejected = afterWrong.bad || /wrong key/i.test(afterWrong.text);
  const wrongNotTyped = !afterWrong.doneA && !/\ba\b/.test(afterF.slice(0, 40));
  const fAccepted = /space/i.test(afterF) || /data-oo-accepted/.test(afterF) || afterF !== before.text;
  const onlyThose = !afterSpace.shiftKey && !afterSpace.question;
  const ok = before.stage === "meet" || /meet the key/i.test(before.text);
  return {
    ok: ok && wrongRejected && fAccepted && onlyThose,
    detail: [
      ok ? "stage 1 is Meet the key" : `stage is "${before.stage || "NOT FOUND"}"`,
      wrongRejected ? "letter a is rejected" : "letter a was not rejected",
      fAccepted ? "f is accepted" : "f did not advance the line",
      onlyThose ? "Shift and ? are not on stage 1" : "Shift or ? is on L01 stage 1",
    ].join("; "),
    wrongNotTyped,
  };
}

async function openTeacher(page, password) {
  const opened = await page.evaluate(() => {
    if (window.OOTeacher && typeof window.OOTeacher.open === "function") {
      try { window.OOTeacher.open(); } catch (err) { /* the button path still runs */ }
    }
    const nodes = [...document.querySelectorAll("button, a")];
    const node = nodes.find((el) => /teacher/i.test(el.textContent || "") || el.id === "teacher");
    if (node) node.click();
    return !!node || !!(window.OOTeacher && window.OOTeacher.open);
  });
  const field = page.locator("input[type='password'], input[name='password'], #pw, [data-oo-password]");
  if (await field.count()) {
    await field.first().fill(password);
    const go = page.locator("#pw-go, button:has-text('Open'), button:has-text('Unlock')");
    if (await go.count()) await go.first().click();
    else await field.first().press("Enter");
  }
  await page.waitForTimeout(150);
  return opened;
}

export async function runBrowserChecks(opts) {
  const { origin, clips, chromium, budgetMs = 20000 } = opts;
  const executablePath = chromeExecutable();
  const browser = await chromium.launch({
    headless: true,
    args: ["--autoplay-policy=no-user-gesture-required"],
    ...(executablePath ? { executablePath } : {}),
  });
  const checks = [];
  const consoleErrors = [];
  const http404 = [];
  const pageErrors = [];
  const track = (page) => {
    page.on("pageerror", (error) => pageErrors.push(String(error && error.message ? error.message : error)));
    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      const text = msg.text();
      if (/Failed to load resource/i.test(text) && /404/.test(text)) return;
      consoleErrors.push(text.slice(0, 300));
    });
    page.on("response", (response) => {
      if (response.status() !== 404) return;
      const url = response.url();
      if (url.endsWith("/favicon.ico")) return;
      http404.push(url);
    });
  };
  const network = () => {
    const pending = [];
    const unexpected = [];
    const allowed = [];
    const mirrors = [];
    for (const url of http404) {
      let mirror = false;
      try {
        const parsed = new URL(url);
        mirror = (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost")
          && parsed.pathname.startsWith("/operation-override-media/");
      } catch { mirror = false; }
      if (urlMatchesNullSlot(url, clips || { films: {} })) allowed.push(url);
      else if (pendingReason(url)) pending.push(`${pendingReason(url)}: ${url}`);
      else if (mirror) mirrors.push(url);
      else unexpected.push(url);
    }
    checks.push(result(
      "no-unexpected-404",
      unexpected.length === 0 ? "PASS" : "FAIL",
      unexpected.length === 0
        ? `404s are only null film slots (${allowed.length}) or local mirrors of operation-override-media (${mirrors.length}). Live film and voice URLs are checked on their own.`
        : unexpected.slice(0, 12).join("\n"),
    ));
    if (pending.length) {
      checks.push(result("pending-resources", "PENDING", [...new Set(pending)].slice(0, 12).join("\n")));
    }
    const errors = [...pageErrors, ...consoleErrors];
    checks.push(result(
      "no-console-errors",
      errors.length === 0 ? "PASS" : "FAIL",
      errors.length === 0 ? "no console errors" : errors.slice(0, 8).join("\n"),
    ));
  };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    track(page);
    const response = await page.goto(`${origin}/oo-game-try/`, { waitUntil: "domcontentloaded", timeout: 15000 });
    const status = response ? response.status() : 0;
    if (status === 404) {
      const ids = [
        "title-test-notice", "language-picker", "arabic-rtl", "flow-opening-to-l02",
        "opening-film-or-still", "map-balloon-not-walk", "l01-beats", "l01-stage1-keys",
        "key-won-then-l02", "teacher-l37-shift", "shift-absent-before-l37", "r01-after-l04",
        "ending-no-countdown", "no-unexpected-404", "no-console-errors", "no-timer-dom",
        "no-door-key-dom", "no-walk-travel-dom",
      ];
      await browser.close();
      return {
        checks: ids.map((id) => result(id, "NOT FOUND", "oo-game-try/index.html is not in this tree")),
        consoleErrors,
        http404,
        pageErrors,
      };
    }

    const mode = await page.evaluate(() => (document.body && document.body.dataset && document.body.dataset.ooScene ? "fixture" : "shell"));
    if (mode === "shell") {
      checks.push(...await runShellChecks(browser, origin, budgetMs, track));
      network();
      return { checks, consoleErrors, http404, pageErrors };
    }

    const home = await readSnap(page);
    const titleOk = /test/i.test(home.title) && /\bTEST\b/.test(home.text);
    checks.push(result(
      "title-test-notice",
      titleOk ? "PASS" : "FAIL",
      titleOk ? `title "${home.title}" and a visible TEST notice` : `title "${home.title}"; visible text does not show a TEST notice`,
    ));

    const langs = await page.evaluate(() => {
      const select = document.querySelector("select[data-oo-lang], select");
      if (select) return [...select.options].map((option) => option.value || option.textContent.trim());
      return [...document.querySelectorAll("[data-lang]")].map((el) => el.getAttribute("data-lang"));
    });
    const missingLangs = LANGS.filter((code) => !langs.includes(code));
    checks.push(result(
      "language-picker",
      missingLangs.length === 0 ? "PASS" : "FAIL",
      missingLangs.length === 0 ? `15 languages: ${LANGS.join(", ")}` : `NOT FOUND in the picker: ${missingLangs.join(", ") || "(no picker)"}`,
    ));

    const arabic = page.locator("select[data-oo-lang], select").first();
    if (await arabic.count()) await arabic.selectOption("ar").catch(() => {});
    else await page.locator("[data-lang='ar']").first().click().catch(() => {});
    await page.waitForTimeout(100);
    const rtl = await page.evaluate(() => ({
      dir: document.documentElement.getAttribute("dir") || "",
      computed: getComputedStyle(document.documentElement).direction,
    }));
    const rtlOk = rtl.dir === "rtl" || rtl.computed === "rtl";
    checks.push(result("arabic-rtl", rtlOk ? "PASS" : "FAIL", rtlOk ? "Arabic sets dir=rtl" : `dir is "${rtl.dir || rtl.computed || "unset"}"`));
    if (await arabic.count()) await arabic.selectOption("en").catch(() => {});

    const seen = await driveFlow(page, budgetMs, true);
    const names = seen.map((item) => item.scene);
    const opening = seen.find((item) => item.scene === "opening");
    checks.push(result(
      "opening-film-or-still",
      opening && opening.media ? "PASS" : "FAIL",
      opening && opening.media ? `opening media is ${opening.media}` : "NOT FOUND: opening film or still",
    ));
    const map = seen.find((item) => item.scene === "map");
    const mapWalk = map && /\bwalk/i.test(map.text);
    const mapBalloon = map && /balloon|flight|fly/i.test(map.text);
    checks.push(result(
      "map-balloon-not-walk",
      map && mapBalloon && !mapWalk ? "PASS" : "FAIL",
      !map ? "NOT FOUND: map flight" : mapWalk ? `travel caption says walk: ${map.text.slice(0, 160)}` : mapBalloon ? "balloon flight, no walk" : `map text has no balloon: ${map.text.slice(0, 160)}`,
    ));
    const needBeats = ["arrival", "greeting", "friend", "history"];
    const beatOk = needBeats.every((name) => names.includes(name));
    checks.push(result(
      "l01-beats",
      beatOk ? "PASS" : "FAIL",
      beatOk ? "L01 arrival, greeting, friend, history" : `NOT FOUND: ${needBeats.filter((name) => !names.includes(name)).join(", ")}`,
    ));

    const stage = names.includes("lesson") ? await playStageOne(page) : { ok: false, detail: "NOT FOUND: lesson iframe" };
    checks.push(result("l01-stage1-keys", stage.ok ? "PASS" : "FAIL", stage.detail));

    if (names.includes("lesson") && !names.includes("key-won")) {
      await page.evaluate(() => {
        window.postMessage({ type: "oo-lesson-done", id: "L01" }, "*");
      }).catch(() => {});
      const more = await driveFlow(page, Math.min(budgetMs, 8000), false);
      for (const item of more) {
        if (!names.includes(item.scene)) {
          seen.push(item);
          names.push(item.scene);
        }
      }
    }
    const flowOk = FLOW.every((name) => names.includes(name)) && names.indexOf("opening") < names.indexOf("l02");
    checks.push(result(
      "flow-opening-to-l02",
      flowOk ? "PASS" : "FAIL",
      flowOk ? names.join(" → ") : `saw ${names.join(" → ") || "nothing"}; want ${FLOW.join(" → ")}`,
    ));
    const keyWon = names.includes("key-won") && names.includes("l02") && names.indexOf("key-won") < names.indexOf("l02");
    checks.push(result(
      "key-won-then-l02",
      keyWon ? "PASS" : "FAIL",
      keyWon ? "key-won then L02" : `order is ${names.join(" → ") || "NOT FOUND"}`,
    ));

    await page.goto(`${origin}/oo-game-try/`, { waitUntil: "domcontentloaded" });
    await openTeacher(page, "nope");
    const wrongOpen = await page.evaluate(() => !!document.querySelector("[data-oo-jump], #jumps:not([hidden])"));
    await openTeacher(page, "MRJ43");
    const jumps = await page.evaluate(() => {
      const nodes = [...document.querySelectorAll("[data-oo-jump], #jumps button, #jumps a")];
      return nodes.map((el) => (el.getAttribute("data-oo-jump") || el.textContent || "").trim());
    });
    const order = r01From(jumps);
    const l37 = page.locator("[data-oo-jump='L37'], #jumps button:has-text('L37')").first();
    let shiftOnL37 = false;
    let shiftDetail = "NOT FOUND: teacher jump to L37";
    if (await l37.count()) {
      await l37.click();
      await page.waitForTimeout(200);
      const frame = await lessonFrame(page, "L37");
      if (frame) {
        const start = frame.locator("#start, button:has-text('Start the lesson')");
        if (await start.count()) await start.first().click();
        const practice = frame.locator("button[data-stage='1'], button:has-text('Practice')");
        if (await practice.count()) await practice.first().click().catch(() => {});
        const info = await frame.evaluate(() => ({
          text: document.body.innerText,
          shift: !!document.querySelector("[data-key='Shift']"),
          question: !!document.querySelector("[data-key='?']"),
        }));
        shiftOnL37 = info.shift && info.question;
        shiftDetail = shiftOnL37 ? "L37 shows Shift and ?" : `L37 Shift=${info.shift} ?=${info.question}`;
      } else shiftDetail = "L37 did not load lessons/play.html";
    }
    checks.push(result(
      "teacher-l37-shift",
      !wrongOpen && shiftOnL37 ? "PASS" : "FAIL",
      `${wrongOpen ? "wrong password opened the jump list; " : "wrong password stayed shut; "}${shiftDetail}`,
    ));

    const l01jump = page.locator("[data-oo-jump='L01'], #jumps button:has-text('L01')").first();
    let earlyShift = false;
    if (await l01jump.count()) {
      await l01jump.click();
      await page.waitForTimeout(150);
      const frame = await lessonFrame(page, "L01");
      if (frame) {
        earlyShift = await frame.evaluate(() => !!document.querySelector("[data-key='Shift'], [data-key='?']"));
      }
    }
    checks.push(result(
      "shift-absent-before-l37",
      jumps.length > 0 && !earlyShift ? "PASS" : "FAIL",
      jumps.length === 0 ? "NOT FOUND: lesson jump list" : earlyShift ? "L01 shows Shift or ?" : "L01 does not show Shift or ?",
    ));
    checks.push(result(
      "r01-after-l04",
      order.ok ? "PASS" : "FAIL",
      order.found ? `after L04 the list has ${order.next || "nothing"}` : "NOT FOUND: lesson order",
    ));

    const ending = page.locator("[data-oo-jump='ending'], #jumps button:has-text('Ending')").first();
    let endingDetail = "NOT FOUND: ending";
    let endingOk = false;
    if (await ending.count()) {
      await ending.click();
      await page.waitForTimeout(200);
      const snap = await readSnap(page);
      const timer = await page.evaluate(() => {
        const nodes = [...document.querySelectorAll("[role='timer'], .timer, .countdown, [data-timer], [data-countdown]")];
        const text = document.body.innerText || "";
        return {
          nodes: nodes.length,
          text: /\b(time left|time is up|seconds left|countdown|60 new seconds)\b/i.test(text),
        };
      });
      const numbers = [];
      const sample = async () => page.evaluate(() => {
        const el = document.querySelector("[data-oo-final], #final, body");
        const match = (el && el.innerText || "").match(/\b\d+\b/);
        return match ? Number(match[0]) : null;
      });
      numbers.push(await sample());
      await page.waitForTimeout(400);
      numbers.push(await sample());
      const ticking = numbers[0] != null && numbers[1] != null && numbers[1] < numbers[0];
      endingOk = /final|ending|keycap|home/i.test(snap.text) && !timer.nodes && !timer.text && !ticking;
      endingDetail = endingOk
        ? "ending final line has no countdown"
        : `timer nodes=${timer.nodes} timer text=${timer.text} ticking=${ticking} text="${snap.text.slice(0, 140)}"`;
    }
    checks.push(result("ending-no-countdown", endingOk ? "PASS" : "FAIL", endingDetail));

    const bodyTimer = await page.evaluate(() => document.querySelectorAll("[role='timer'], .countdown, [data-countdown]").length);
    checks.push(result("no-timer-dom", bodyTimer === 0 ? "PASS" : "FAIL", bodyTimer === 0 ? "no timer elements" : `${bodyTimer} timer elements`));
    const door = await page.evaluate(() => /\b(door|house|skeleton|car)\s+keys?\b/i.test(document.body.innerText || ""));
    checks.push(result("no-door-key-dom", door ? "FAIL" : "PASS", door ? "visible door-key wording" : "no door-key wording on the ending screen"));
    const mapAgain = seen.find((item) => item.scene === "map");
    checks.push(result(
      "no-walk-travel-dom",
      mapAgain && !/\bwalk/i.test(mapAgain.text) ? "PASS" : "FAIL",
      mapAgain ? (/\bwalk/i.test(mapAgain.text) ? mapAgain.text.slice(0, 160) : "map caption has no walk") : "NOT FOUND: map caption",
    ));

    const unexpected = http404.filter((url) => !urlMatchesNullSlot(url, clips || { films: {} }));
    const allowed = http404.filter((url) => urlMatchesNullSlot(url, clips || { films: {} }));
    checks.push(result(
      "no-unexpected-404",
      unexpected.length === 0 ? "PASS" : "FAIL",
      unexpected.length === 0
        ? `404s are only null film slots (${allowed.length})`
        : unexpected.slice(0, 12).join("\n"),
    ));
    const errors = [...pageErrors, ...consoleErrors];
    checks.push(result(
      "no-console-errors",
      errors.length === 0 ? "PASS" : "FAIL",
      errors.length === 0 ? "no console errors" : errors.slice(0, 8).join("\n"),
    ));
    return { checks, consoleErrors, http404, pageErrors, seen: names };
  } finally {
    await browser.close();
  }
}

function r01From(jumps) {
  const ids = jumps.map((label) => {
    const match = String(label).match(/\b(L\d{2}|R\d{2})\b/);
    return match ? match[1] : "";
  }).filter(Boolean);
  const at = ids.indexOf("L04");
  if (at < 0) return { found: false, ok: false, next: "" };
  return { found: true, ok: ids[at + 1] === "R01", next: ids[at + 1] || "" };
}

export function loadClips(root) {
  const file = path.join(root, "oo-game-try", "content", "clips.json");
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
