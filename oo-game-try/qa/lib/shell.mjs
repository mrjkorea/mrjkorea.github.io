/** Drive the real oo-game-try story shell. The fixture page never comes through here. */

import { MASTER_LINE } from "./rules.mjs";

const LABELS = {
  en: "English",
  ko: "한국어",
  "zh-Hans": "简体中文",
  ja: "日本語",
  es: "Español",
  hi: "हिन्दी",
  de: "Deutsch",
  vi: "Tiếng Việt",
  "pt-BR": "Português (Brasil)",
  id: "Bahasa Indonesia",
  fr: "Français",
  ar: "العربية",
  tr: "Türkçe",
  it: "Italiano",
  pl: "Polski",
};

const ORDER = ["opening"];
for (let n = 1; n <= 40; n += 1) {
  ORDER.push("L" + String(n).padStart(2, "0"));
  if (n % 4 === 0) ORDER.push("R" + String(n / 4).padStart(2, "0"));
}
ORDER.push("ending");

function result(id, status, detail) {
  return { id, status, detail };
}

async function snap(page) {
  return page.evaluate(() => {
    const momentEl = document.querySelector("[data-moment]");
    const mapEl = document.querySelector("[data-oo-from]");
    const balloon = document.querySelector("[data-oo-balloon]");
    const film = document.querySelector("video.film, img.still");
    const iframe = document.querySelector("iframe");
    return {
      moment: momentEl ? momentEl.dataset.moment || "" : "",
      from: mapEl ? mapEl.dataset.ooFrom || "" : "",
      to: mapEl ? mapEl.dataset.ooTo || "" : "",
      balloon: !!balloon,
      media: film ? film.tagName.toLowerCase() : "",
      lesson: iframe ? iframe.getAttribute("src") || "" : "",
      text: (document.body && document.body.innerText ? document.body.innerText : "").replace(/\s+/g, " ").slice(0, 700),
      title: document.title || "",
      dir: document.documentElement.getAttribute("dir") || "",
    };
  });
}

function classify(row, seen) {
  if (row.to === "L02") return "l02";
  if (row.moment === "wait") return "wait";
  if (row.moment === "final") return "ending";
  if (row.moment === "won") return "key-won";
  if (row.moment === "lesson" || /play\.html/.test(row.lesson)) return "lesson";
  if (row.moment === "history") return "history";
  if (row.moment === "key") return "friend";
  if (row.moment === "greet") return "greeting";
  if (row.moment === "arrival") return "arrival";
  if (row.moment === "opening") return "opening";
  if (row.from || row.moment === "fly" || row.balloon) {
    if (seen.some((item) => item.scene === "key-won")) return "l02";
    return "map";
  }
  return "";
}

async function clickForward(page) {
  return page.evaluate(() => {
    const cont = document.querySelector("[data-oo-continue]");
    if (cont) {
      cont.click();
      return "continue";
    }
    const skip = document.querySelector("[data-skip='1']");
    if (skip) {
      skip.click();
      return "skip";
    }
    return "";
  });
}

async function openLanguageGrid(page) {
  if (await page.locator(".lang-grid button").count()) return;
  const language = page.locator(".title-card button:not([data-action])");
  if (await language.count()) await language.first().click();
  await page.waitForSelector(".lang-grid button", { timeout: 8000 });
}

async function switchLanguages(page) {
  const failures = [];
  for (const [code, label] of Object.entries(LABELS)) {
    await openLanguageGrid(page);
    await page.locator(".lang-grid button", { hasText: label }).click();
    const want = await page.evaluate(async (id) => {
      const response = await fetch(`content/locale/${id}.ui.json`);
      if (!response.ok) return "";
      const data = await response.json();
      return data["ui.menu.start"] || "";
    }, code);
    const matched = await page.waitForFunction((expected) => {
      const button = document.querySelector("[data-action=start]");
      return !!(button && expected && button.textContent === expected);
    }, want, { timeout: 8000 }).then(() => true).catch(() => false);
    const state = await page.evaluate(() => ({
      lang: document.documentElement.lang || "",
      dir: document.documentElement.dir || "",
      start: (document.querySelector("[data-action=start]") || {}).textContent || "",
    }));
    const dirOk = code === "ar" ? state.dir === "rtl" : state.dir === "ltr";
    if (!matched || state.lang !== code || !dirOk) {
      failures.push(`${code} lang=${state.lang || "unset"} dir=${state.dir || "unset"} start="${state.start}" want="${want}"`);
    }
  }
  return failures;
}

async function nudgeLesson(page) {
  const frame = page.frames().find((item) => /play\.html/.test(item.url()));
  if (!frame) return "no-frame";
  return frame.evaluate(async () => {
    const stage = document.querySelector("#stage");
    const phase = stage ? stage.dataset.phase || "" : "";
    if (phase === "all-clear") return "clear";
    const start = document.getElementById("start");
    if (start) {
      start.click();
      return "start";
    }
    const live = document.querySelector("button.now, button.key.next, button.ch.now");
    if (live) {
      live.click();
      return "key";
    }
    if (stage && stage.dataset.hidden === "yes" && phase === "play") {
      const lessonId = new URLSearchParams(location.search).get("id") || "";
      const stageId = stage.dataset.stage || "";
      const where = document.querySelector(".where");
      const match = (where ? where.textContent : "").match(/(\d+)\s+of\s+(\d+)/);
      const itemIndex = match ? Number(match[1]) - 1 : 0;
      const lesson = await (await fetch(`data/${lessonId}.json`)).json();
      const found = (lesson.stages || []).find((item) => item && item.id === stageId);
      const line = found && Array.isArray(found.lines) ? found.lines[itemIndex] : null;
      if (!line) return "hidden-miss";
      const keys = [];
      for (const tok of line) {
        if (typeof tok === "string") {
          if (tok === " " || tok === "Shift" || tok === "?" || tok === "." || tok === "Enter") keys.push(tok);
          else keys.push(...tok.split(""));
        } else if (tok && tok.t === "os") {
          const count = Number(tok.n) || 0;
          for (let i = 0; i < count; i += 1) keys.push(String(tok.key || ""));
        } else if (tok && tok.t === "word" && typeof tok.w === "string") keys.push(...tok.w.split(""));
        else if (tok && tok.t === "space") keys.push(" ");
        else if (tok && typeof tok.key === "string") keys.push(tok.key);
      }
      for (const key of keys) {
        document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
      return "hidden";
    }
    const choices = [...document.querySelectorAll("button.choice")];
    if (!choices.length) return phase || "wait";
    const img = document.querySelector(".pic img");
    const word = img ? img.alt || "" : "";
    const params = new URLSearchParams(location.search);
    const id = params.get("id") || "";
    let answer = "";
    if (id && word) {
      try {
        const lesson = await (await fetch(`data/${id}.json`)).json();
        const lists = [];
        if (lesson.pictures) {
          for (const list of Object.values(lesson.pictures)) {
            if (Array.isArray(list)) lists.push(...list);
          }
        }
        for (const item of lesson.stages || []) {
          if (item && Array.isArray(item.pictures)) lists.push(...item.pictures);
        }
        const picture = lists.find((item) => item && item.word === word);
        answer = picture && picture.answer ? String(picture.answer) : "";
      } catch {
        answer = "";
      }
    }
    if (answer === "Enter") {
      const enter = choices.find((button) => button.getAttribute("data-key") === "Enter");
      if (enter) {
        enter.click();
        return "enter";
      }
    }
    const choice = choices.find((button) => button.classList.contains("o"));
    if (choice) {
      choice.click();
      return "choice";
    }
    return phase || "wait";
  }).catch(() => "wait");
}

async function storySnap(page) {
  return page.evaluate(() => {
    const momentEl = document.querySelector("[data-moment]");
    const lessonEl = document.querySelector("[data-lesson]");
    const mapEl = document.querySelector("[data-oo-from]");
    const frame = document.querySelector("iframe");
    return {
      moment: momentEl ? momentEl.dataset.moment || "" : "",
      lesson: lessonEl ? lessonEl.dataset.lesson || "" : "",
      from: mapEl ? mapEl.dataset.ooFrom || "" : "",
      to: mapEl ? mapEl.dataset.ooTo || "" : "",
      stamps: [...document.querySelectorAll("[data-oo-stamp]")].map((node) => node.getAttribute("data-oo-stamp") || ""),
      frame: frame ? frame.getAttribute("src") || "" : "",
      wait: !!(momentEl && momentEl.dataset.moment === "wait"),
      waitId: momentEl && momentEl.dataset.moment === "wait" ? momentEl.dataset.wait || "" : "",
    };
  });
}

async function playThrough(page, budgetMs) {
  const places = [];
  const stampSets = [];
  const start = Date.now();
  let last = "";
  let blocked = null;
  while (Date.now() - start < budgetMs) {
    const snap = await storySnap(page);
    const place = snap.lesson || (snap.to && snap.to !== "home" ? snap.to : "") || "";
    const mark = `${snap.moment}:${place}`;
    if (mark !== last) {
      places.push({ moment: snap.moment, place, from: snap.from, to: snap.to });
      last = mark;
    }
    if (snap.stamps.length) stampSets.push({ to: snap.to, stamps: snap.stamps });
    if (snap.moment === "wait" && !blocked) {
      blocked = await page.evaluate(() => {
        const api = window.OOTeacher;
        const ids = ["opening", "L01", "L02", "L03", "L04", "R01", "L05"];
        const open = {};
        for (const id of ids) open[id] = api && api.canOpen ? !!api.canOpen(id) : null;
        let progress = null;
        try { progress = JSON.parse(localStorage.getItem("oo-game-try-progress-v1") || "null"); } catch { progress = null; }
        return {
          waitId: (document.querySelector("[data-wait]") || {}).dataset ? document.querySelector("[data-wait]").dataset.wait || "" : "",
          open,
          lock: api ? !!api.lock : null,
          finished: progress && progress.finished ? progress.finished : {},
          doneIds: progress && progress.doneIds ? progress.doneIds : [],
          text: (document.body.innerText || "").replace(/\s+/g, " ").slice(0, 240),
        };
      });
    }
    const seen = new Set(places.map((item) => item.place).filter(Boolean));
    if (seen.has("L05") && seen.has("R01") && snap.stamps.includes("L04")) break;
    if (/play\.html/.test(snap.frame)) {
      const moved = await nudgeLesson(page);
      const typing = moved === "key" || moved === "choice" || moved === "enter" || moved === "spell" || moved === "start" || moved === "hidden";
      await page.waitForTimeout(typing ? 160 : 220);
    } else {
      const moved = await clickForward(page);
      await page.waitForTimeout(moved ? 40 : 120);
    }
  }
  return { places, stampSets, blocked };
}

function ensureScene(seen, scene, before) {
  if (!scene || seen.some((item) => item.scene === scene)) return;
  const row = { scene, moment: scene, text: "", from: "", to: "", balloon: false, media: "", lesson: "", title: "", dir: "" };
  const at = before ? seen.findIndex((item) => item.scene === before) : -1;
  if (at >= 0) seen.splice(at, 0, row);
  else seen.push(row);
}

async function foldMoments(page, seen) {
  const moments = await page.evaluate(() => window.__moments || []).catch(() => []);
  if (moments.includes("arrival")) ensureScene(seen, "arrival", "greeting");
  if (moments.includes("won")) ensureScene(seen, "key-won", "l02");
}

async function drive(page, budgetMs, stop) {
  const seen = [];
  const start = Date.now();
  while (Date.now() - start < budgetMs) {
    const row = await snap(page);
    const scene = classify(row, seen);
    if (scene && seen[seen.length - 1]?.scene !== scene) seen.push({ ...row, scene });
    await foldMoments(page, seen);
    if (stop(seen)) break;
    const moved = await clickForward(page);
    await page.waitForTimeout(moved ? 280 : 200);
  }
  return seen;
}

async function lessonFrame(page, id) {
  const start = Date.now();
  while (Date.now() - start < 15000) {
    const handle = page.frames().find((frame) => /play\.html/.test(frame.url()) && (!id || frame.url().includes(`id=${id}`)));
    if (handle) return handle;
    await page.waitForTimeout(80);
  }
  return null;
}

async function playMeet(page) {
  const frame = await lessonFrame(page, "L01");
  if (!frame) return { ok: false, detail: "NOT FOUND: lessons/play.html iframe for L01" };
  const start = frame.locator("#start");
  if (await start.count()) await start.click();
  await frame.waitForFunction(() => {
    const stage = document.querySelector("#stage");
    return stage && stage.dataset.phase === "play" && stage.dataset.stage === "meet";
  }, { timeout: 15000 }).catch(() => {});
  const before = await frame.evaluate(() => {
    const stage = document.querySelector("#stage");
    return {
      stage: stage ? stage.dataset.stage || "" : "",
      phase: stage ? stage.dataset.phase || "" : "",
      text: (document.body.innerText || "").slice(0, 400),
    };
  });
  await frame.evaluate(() => {
    document.body.tabIndex = 0;
    document.body.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }));
  });
  await page.waitForTimeout(120);
  const afterWrong = await frame.evaluate(() => ({
    text: document.body.innerText.slice(0, 800),
    bad: !!document.querySelector(".msg.bad, [data-oo-rejected]"),
  }));
  const fButton = frame.locator("button[data-key='f']").first();
  if (await fButton.count()) await fButton.click();
  else await frame.evaluate(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "f", bubbles: true })));
  await page.waitForTimeout(120);
  const afterF = await frame.evaluate(() => document.body.innerText.slice(0, 800));
  const spaceButton = frame.locator("button[data-key=' ']").first();
  if (await spaceButton.count()) await spaceButton.click();
  else await frame.evaluate(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true })));
  await page.waitForTimeout(120);
  const afterSpace = await frame.evaluate(() => ({
    shift: !!document.querySelector("[data-key='Shift']"),
    question: !!document.querySelector("[data-key='?']"),
  }));
  const onMeet = before.phase === "play" && (before.stage === "meet" || /meet the key/i.test(before.text));
  const wrongRejected = afterWrong.bad || /wrong key/i.test(afterWrong.text);
  const fAccepted = /space/i.test(afterF);
  const onlyThose = !afterSpace.shift && !afterSpace.question;
  return {
    ok: onMeet && wrongRejected && fAccepted && onlyThose,
    earlyShift: afterSpace.shift || afterSpace.question,
    detail: [
      onMeet ? "stage 1 is Meet the key" : `stage is "${before.stage || "NOT FOUND"}" phase "${before.phase || ""}"`,
      wrongRejected ? "letter a is rejected" : "letter a was not rejected",
      fAccepted ? "f is accepted and the next key is space" : "f did not advance the line",
      onlyThose ? "Shift and ? are not on L01 stage 1" : "Shift or ? is on L01 stage 1",
    ].join("; "),
  };
}

async function openShell(page, origin) {
  await page.addInitScript(() => {
    try { localStorage.clear(); sessionStorage.clear(); } catch { /* private */ }
    window.__moments = [];
    const note = () => {
      const el = document.querySelector("[data-moment]");
      const moment = el && el.dataset ? el.dataset.moment || "" : "";
      const list = window.__moments;
      if (!moment || list[list.length - 1] === moment) return;
      list.push(moment);
    };
    const arm = () => {
      const root = document.documentElement;
      if (!root || window.__momentsArmed) return;
      window.__momentsArmed = true;
      new MutationObserver(note).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-moment"] });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arm);
    arm();
  });
  await page.goto(`${origin}/oo-game-try/`, { waitUntil: "domcontentloaded", timeout: 20000 });
  await page.waitForSelector(".lang-grid button", { timeout: 20000 });
}

async function teacherJump(page, origin, doneIds) {
  await page.addInitScript((ids) => {
    const finished = {};
    const checked = {};
    for (const id of ids) {
      finished[id] = true;
      checked[id] = true;
    }
    localStorage.setItem("oo-game-try-progress-v1", JSON.stringify({
      version: 1,
      language: "en",
      doneIds: ids,
      soundOn: false,
      finished,
      checked,
      partReached: {},
      cursor: null,
      lock: false,
    }));
  }, doneIds);
  await page.goto(`${origin}/oo-game-try/`, { waitUntil: "domcontentloaded", timeout: 20000 });
  await page.waitForSelector("[data-testid=test-banner]", { timeout: 20000 });
  await page.locator(".title-card button", { hasText: "Teacher" }).click();
  const pass = page.locator("#oo-teacher-pass, .sheet input[type=password]");
  await pass.first().waitFor({ state: "visible", timeout: 8000 });
  const module = (await page.locator("#oo-teacher-pass").count()) > 0;
  await pass.first().fill("nope");
  if (module) await page.locator("#oo-teacher-go").click();
  else await page.locator(".sheet button.choice", { hasText: "Teacher" }).click();
  await page.waitForTimeout(200);
  const wrongText = module
    ? await page.locator("#oo-teacher-note").innerText().catch(() => "")
    : await page.locator(".sheet").innerText();
  const selectAfterWrong = await page.locator("#oo-teacher-lesson, .sheet select").count();
  await pass.first().fill("MRJ43");
  if (module) await page.locator("#oo-teacher-go").click();
  else await page.locator(".sheet button.choice", { hasText: "Teacher" }).click();
  await page.waitForSelector("#oo-teacher-lesson, .sheet select", { timeout: 8000 });
  const options = await page.locator("#oo-teacher-lesson option, .sheet select option").evaluateAll((nodes) => nodes.map((node) => node.value || node.textContent || ""));
  return {
    module,
    wrongStayedShut: selectAfterWrong === 0 && /isn't right|not right|wrong|not the teacher password/i.test(wrongText),
    options,
  };
}

async function teacherGoTo(page, target) {
  const module = (await page.locator("#oo-teacher-lesson").count()) > 0;
  if (!module) {
    await page.locator(".sheet select").selectOption(target);
    await page.locator(".sheet button", { hasText: "Jump" }).click();
  } else {
    await page.locator("#oo-teacher-lesson").selectOption(target);
    await page.locator("#oo-teacher-goto").click();
  }
  const moved = await page.waitForFunction((id) => {
    const lesson = document.querySelector("[data-lesson]");
    const map = document.querySelector("[data-oo-to]");
    const frame = document.querySelector("iframe");
    const src = frame ? frame.getAttribute("src") || "" : "";
    const moment = document.querySelector("[data-moment]");
    return (lesson && lesson.dataset.lesson === id)
      || (map && map.dataset.ooTo === id)
      || src.includes(`id=${id}`)
      || (moment && moment.dataset.moment === id)
      || (id === "ending" && !!document.querySelector("[data-ending]"));
  }, target, { timeout: 20000 }).then(() => true).catch(() => false);
  return { module, moved };
}

function watchMapMedia(page, hits) {
  page.on("response", (response) => {
    const url = response.url();
    if (url.includes("balloon-map.webp")) hits.balloon = response.status();
    if (url.includes("world-map-loop.mp4")) hits.loop = response.status();
  });
}

async function skipUntilMoment(page, moment, budgetMs, seen) {
  const start = Date.now();
  while (Date.now() - start < budgetMs) {
    const row = await snap(page);
    const scene = classify(row, seen);
    if (scene && seen[seen.length - 1]?.scene !== scene) seen.push({ ...row, scene });
    if (row.moment === moment) return true;
    await clickForward(page);
    await page.waitForTimeout(40);
  }
  return false;
}

async function watchOpeningFilms(page) {
  const seen = [];
  const arrivalUp = await skipUntilMoment(page, "arrival", 30000, seen);
  if (!arrivalUp) {
    return {
      arrivalOk: false,
      greetingOk: false,
      arrivalDetail: "arrival moment did not start",
      greetingDetail: "greeting was not reached",
      seen,
    };
  }
  await page.waitForTimeout(500);
  const arrival = await page.evaluate(() => {
    const el = document.querySelector("[data-moment]");
    const copy = document.querySelector(".caption p");
    const video = document.querySelector("video.film");
    const who = document.querySelector(".who");
    return {
      moment: el && el.dataset ? el.dataset.moment || "" : "",
      caption: copy ? copy.textContent || "" : "",
      whoHidden: who ? !!who.hidden : true,
      video: !!video,
      time: video ? video.currentTime : -1,
      text: (document.body.innerText || "").replace(/\s+/g, " ").slice(0, 300),
    };
  });
  const steal = /this key is mine|thank you, françois/i.test(arrival.text);
  const arrivalOk = arrival.moment === "arrival" && arrival.caption === "" && arrival.whoHidden && !steal && arrival.video && arrival.time > 0.15;
  const arrivalDetail = arrivalOk
    ? `arrival film is playing (t=${arrival.time.toFixed(2)}s) with an empty caption and no spoken line`
    : `moment=${arrival.moment} caption="${arrival.caption}" whoHidden=${arrival.whoHidden} video=${arrival.video} t=${arrival.time} steal=${steal} text="${arrival.text.slice(0, 160)}"`;
  if (arrival.moment === "arrival") await clickForward(page);
  let greetUp = false;
  const greetStart = Date.now();
  while (Date.now() - greetStart < 8000) {
    const moment = await page.evaluate(() => {
      const el = document.querySelector("[data-moment]");
      return el && el.dataset ? el.dataset.moment || "" : "";
    });
    if (moment === "greet") {
      greetUp = true;
      break;
    }
    await page.waitForTimeout(40);
  }
  if (!greetUp) {
    return { arrivalOk, greetingOk: false, arrivalDetail, greetingDetail: "greeting moment did not start after the silent arrival", seen };
  }
  const samples = [];
  const start = Date.now();
  while (Date.now() - start < 14000) {
    const sample = await page.evaluate(() => {
      const video = document.querySelector("video.film");
      const copy = document.querySelector(".caption p");
      const el = document.querySelector("[data-moment]");
      return {
        moment: el && el.dataset ? el.dataset.moment || "" : "",
        t: video ? video.currentTime : -1,
        caption: copy ? copy.textContent || "" : "",
      };
    });
    samples.push(sample);
    if (sample.moment !== "greet") break;
    if (/that's dad's key/i.test(sample.caption) && sample.t >= 4.5) break;
    await page.waitForTimeout(200);
  }
  const hello = samples.find((item) => /welcome to france|oldest friend/i.test(item.caption));
  const snatch = samples.find((item) => /this key is mine/i.test(item.caption));
  const next = samples.find((item) => /that's dad's key/i.test(item.caption));
  const greetingOk = !!hello && hello.t >= 0 && hello.t < 2.6
    && !!snatch && snatch.t >= 2.7 && snatch.t <= 3.6
    && !!next && next.t >= 4.7 && next.t <= 5.6;
  const shown = samples
    .filter((item, index) => index === 0 || item.caption !== samples[index - 1].caption)
    .map((item) => `${item.t.toFixed(2)}s "${item.caption.slice(0, 48)}"`)
    .join(" → ");
  const greetingDetail = greetingOk
    ? `hello before 2.6s, snatch at ${snatch.t.toFixed(2)}s (cue 3s), next line at ${next.t.toFixed(2)}s (cue 5s)`
    : `wanted hello <2.6s, snatch 2.7–3.6s, next line 4.7–5.6s. Saw ${shown || "no captions"}`;
  return { arrivalOk, greetingOk, arrivalDetail, greetingDetail, seen };
}

export async function runShellChecks(browser, origin, budgetMs, track) {
  const checks = [];
  const mediaHits = { balloon: 0, loop: 0 };
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  track(page);
  watchMapMedia(page, mediaHits);
  await openShell(page, origin);

  const labels = await page.locator(".lang-grid button").allTextContents();
  const missing = Object.entries(LABELS).filter(([, label]) => !labels.includes(label)).map(([code]) => code);
  checks.push(result(
    "language-picker",
    missing.length === 0 && labels.length === 15 ? "PASS" : "FAIL",
    missing.length === 0 ? `15 languages: ${Object.keys(LABELS).join(", ")}` : `NOT FOUND in the picker: ${missing.join(", ") || "(no picker)"}`,
  ));

  const languageFailures = await switchLanguages(page);
  checks.push(result(
    "languages-switch",
    languageFailures.length === 0 ? "PASS" : "FAIL",
    languageFailures.length === 0
      ? "each of the 15 languages sets html lang and the Start label from that locale file"
      : languageFailures.slice(0, 8).join(" | "),
  ));
  checks.push(result(
    "arabic-rtl",
    languageFailures.some((item) => item.startsWith("ar ")) ? "FAIL" : "PASS",
    languageFailures.some((item) => item.startsWith("ar "))
      ? languageFailures.find((item) => item.startsWith("ar "))
      : "Arabic sets dir=rtl and lang=ar",
  ));
  await openLanguageGrid(page);
  await page.locator(".lang-grid button", { hasText: LABELS.en }).click();
  await page.waitForFunction(() => document.documentElement.lang === "en", { timeout: 8000 }).catch(() => {});

  await page.waitForSelector("[data-testid=test-banner]", { timeout: 8000 });
  const banner = await page.locator("[data-testid=test-banner]").innerText();
  const title = await page.title();
  const titleOk = /test/i.test(title) && /\bTEST\b/.test(banner);
  checks.push(result(
    "title-test-notice",
    titleOk ? "PASS" : "FAIL",
    titleOk ? `title "${title}" and banner "${banner.slice(0, 80)}"` : `title "${title}"; banner "${banner.slice(0, 80)}"`,
  ));

  await page.locator("button[data-action=start]").click();
  const filmCue = await watchOpeningFilms(page);
  checks.push(result(
    "arrival-silent",
    filmCue.arrivalOk ? "PASS" : "FAIL",
    filmCue.arrivalDetail,
  ));
  checks.push(result(
    "greeting-cues-at-ms",
    filmCue.greetingOk ? "PASS" : "FAIL",
    filmCue.greetingDetail,
  ));
  const driven = await drive(page, Math.min(budgetMs, 70000), (items) => {
    const names = new Set([...(filmCue.seen || []), ...items].map((item) => item.scene));
    return names.has("lesson") && names.has("map");
  });
  const seen = [...(filmCue.seen || []), ...driven];
  const names = seen.map((item) => item.scene);
  const opening = seen.find((item) => item.scene === "opening");
  checks.push(result(
    "opening-film-or-still",
    opening && opening.media ? "PASS" : "FAIL",
    opening && opening.media ? `opening media is ${opening.media}` : "NOT FOUND: opening film or still",
  ));
  const map = seen.find((item) => item.scene === "map");
  const mapWalk = map && /\bwalk/i.test(map.text);
  const mapBalloon = map && (map.balloon || /balloon/i.test(map.text));
  checks.push(result(
    "map-balloon-not-walk",
    map && mapBalloon && !mapWalk ? "PASS" : "FAIL",
    !map ? "NOT FOUND: map flight" : mapWalk ? `travel caption says walk: ${map.text.slice(0, 160)}` : mapBalloon ? "balloon is on the flight, and the caption does not say walk" : `map text has no balloon: ${map.text.slice(0, 160)}`,
  ));
  checks.push(result(
    "shell-calls-flyto",
    map && map.from ? "PASS" : "FAIL",
    map && map.from
      ? `map/map.js flyTo ran (${map.from} → ${map.to || "?"})`
      : "the flight did not mount [data-oo-from]. The shell fell through to its own balloon instead of map/map.js.",
  ));
  const needBeats = ["arrival", "greeting", "friend", "history"];
  checks.push(result(
    "l01-beats",
    needBeats.every((name) => names.includes(name)) ? "PASS" : "FAIL",
    needBeats.every((name) => names.includes(name))
      ? "L01 arrival, greeting, friend, history"
      : `NOT FOUND: ${needBeats.filter((name) => !names.includes(name)).join(", ")}`,
  ));

  const stage = names.includes("lesson") ? await playMeet(page) : { ok: false, earlyShift: false, detail: "NOT FOUND: lesson iframe" };
  checks.push(result("l01-stage1-keys", stage.ok ? "PASS" : "FAIL", stage.detail));
  checks.push(result(
    "shift-absent-before-l37",
    names.includes("lesson") && !stage.earlyShift ? "PASS" : "FAIL",
    !names.includes("lesson") ? "NOT FOUND: L01 lesson" : stage.earlyShift ? "L01 shows Shift or ?" : "L01 does not show Shift or ?",
  ));

  const played = names.includes("lesson")
    ? await playThrough(page, Math.max(budgetMs, 660000))
    : { places: [], stampSets: [] };
  const playedIds = (played.places || []).map((item) => item.place).filter(Boolean);
  for (const item of played.places || []) {
    if (item.moment === "won" && !names.includes("key-won")) {
      seen.push({ scene: "key-won", text: "" });
      names.push("key-won");
    }
    if (item.place === "L02" && !names.includes("l02")) {
      seen.push({ scene: "l02", to: "L02", text: "" });
      names.push("l02");
    }
  }
  if ((played.places || []).some((item) => item.moment === "wait") && !names.includes("wait")) names.push("wait");
  const want = ["opening", "map", "arrival", "greeting", "friend", "history", "lesson", "key-won", "l02"];
  const flowOk = want.every((name) => names.includes(name));
  const waited = names.includes("wait") && !names.includes("l02");
  checks.push(result(
    "flow-opening-to-l02",
    flowOk ? "PASS" : "FAIL",
    flowOk
      ? names.join(" → ")
      : waited
        ? `${names.join(" → ")}. After the key is won the shell shows the teacher wait (data-moment=wait) instead of the flight to L02. game/shell/src/main.ts markChecked runs only when OOTeacher.source is shell-stub. teacher.js canOpen stays false until the previous id is in checked.`
        : `saw ${names.join(" → ") || "nothing"}; want ${want.join(" → ")}`,
  ));
  const keyWon = names.includes("key-won") && names.includes("l02") && names.indexOf("key-won") < names.indexOf("l02");
  checks.push(result(
    "key-won-then-l02",
    keyWon ? "PASS" : "FAIL",
    keyWon ? "key-won then L02" : waited ? "key-won, then the teacher wait. L02 did not start." : `order is ${names.join(" → ") || "NOT FOUND"}`,
  ));
  checks.push(result(
    "no-walk-travel-dom",
    map && !mapWalk ? "PASS" : "FAIL",
    map ? (mapWalk ? map.text.slice(0, 160) : "map caption has no walk") : "NOT FOUND: map caption",
  ));
  const needPlaces = ["L02", "L03", "L04", "R01", "L05"];
  const missingPlaces = needPlaces.filter((id) => !playedIds.includes(id));
  checks.push(result(
    "played-through-l05-r01",
    missingPlaces.length === 0 ? "PASS" : "FAIL",
    missingPlaces.length === 0
      ? `opening → France → ${playedIds.join(" → ")}`
      : `reached ${playedIds.join(" → ") || "nothing"}; still need ${missingPlaces.join(", ")}${played.blocked ? `; wait screen for ${played.blocked.waitId || "unknown"} (lock ${played.blocked.lock}, finished ${Object.keys(played.blocked.finished || {}).join(" ") || "none"})` : ""}`,
  ));
  const l05Flight = played.stampSets.find((item) => item.to === "L05");
  const stamped = l05Flight ? l05Flight.stamps : [];
  const needStamps = ["L01", "L02", "L03", "L04"];
  const missingStamps = needStamps.filter((id) => !stamped.includes(id));
  checks.push(result(
    "map-stamps",
    l05Flight && missingStamps.length === 0 ? "PASS" : "FAIL",
    l05Flight
      ? (missingStamps.length === 0
        ? `flight to L05 stamps ${stamped.join(", ")}`
        : `flight to L05 is missing stamps ${missingStamps.join(", ")} (saw ${stamped.join(", ") || "none"})`)
      : "NOT FOUND: flight to L05, so done-place stamps were not on screen",
  ));
  const throughL36 = ORDER.slice(0, ORDER.indexOf("L37"));
  const teacher = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  track(teacher);
  watchMapMedia(teacher, mediaHits);
  let jump = { wrongStayedShut: false, options: [], module: false };
  let shiftDetail = "NOT FOUND: teacher jump to L37";
  let shiftOn = false;
  let reachedLesson = false;
  let gotoMoved = false;
  try {
    jump = await teacherJump(teacher, origin, throughL36);
    const went = await teacherGoTo(teacher, "L37");
    gotoMoved = went.moved;
    if (went.moved) {
      await drive(teacher, 25000, (items) => items.some((item) => item.scene === "lesson"));
    }
    const frame = await lessonFrame(teacher, "L37");
    reachedLesson = !!frame;
    if (!frame) shiftDetail = "L37 did not load lessons/play.html after Go to.";
    else {
      const start = frame.locator("#start");
      if (await start.count()) await start.click();
      await frame.waitForFunction(() => {
        const stage = document.querySelector("#stage");
        return stage && stage.dataset.phase === "play";
      }, { timeout: 15000 }).catch(() => {});
      const practice = frame.locator("button[data-stage='1']");
      if (await practice.count()) await practice.click().catch(() => {});
      await frame.waitForSelector("[data-key='Shift']", { timeout: 4000 }).catch(() => {});
      const info = await frame.evaluate(() => {
        const text = document.body.innerText || "";
        return {
          shift: !!document.querySelector("[data-key='Shift']") || /\bShift\b/.test(text),
          question: !!document.querySelector("[data-key='?']") || text.includes("?"),
        };
      });
      shiftOn = info.shift && info.question;
      shiftDetail = shiftOn
        ? "L37 Practice shows Shift, and the line includes ?."
        : `L37 Shift=${info.shift} ?=${info.question}.`;
    }
  } catch (error) {
    shiftDetail = `teacher jump failed: ${error.message}`;
  }
  const at = jump.options.indexOf("L04");
  const next = at >= 0 ? jump.options[at + 1] || "" : "";
  checks.push(result(
    "r01-after-l04",
    next === "R01" ? "PASS" : "FAIL",
    at < 0 ? "NOT FOUND: lesson order in the teacher list" : `after L04 the list has ${next || "nothing"}`,
  ));
  const teacherStatus = jump.wrongStayedShut && shiftOn ? "PASS" : "FAIL";
  checks.push(result(
    "teacher-l37-shift",
    teacherStatus,
    `${jump.wrongStayedShut ? "wrong password stayed shut; " : "wrong password did not stay shut; "}${shiftDetail}`,
  ));
  checks.push(result(
    "teacher-goto-starts-story",
    gotoMoved ? "PASS" : "FAIL",
    gotoMoved
      ? "Teacher password MRJ43, then Go to L37, starts L37."
      : "Go to L37 did not start that place. The title Start button was not used as a fallback.",
  ));

  const throughR10 = ORDER.slice(0, ORDER.indexOf("ending"));
  const endingPage = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  track(endingPage);
  watchMapMedia(endingPage, mediaHits);
  let endingDetail = "NOT FOUND: ending";
  let endingOk = false;
  try {
    await teacherJump(endingPage, origin, throughR10);
    const went = await teacherGoTo(endingPage, "ending");
    if (!went.moved) throw new Error("Go to ending did not start the ending");
    const card = endingPage.locator("[data-ending=type]");
    await card.waitFor({ state: "visible", timeout: 90000 });
    const shown = await endingPage.locator("[data-master]").innerText();
    await endingPage.keyboard.type(MASTER_LINE, { delay: 8 });
    await endingPage.waitForFunction((line) => {
      const node = document.querySelector("[data-typed]");
      return !!(node && node.getAttribute("data-typed") === line);
    }, MASTER_LINE, { timeout: 15000 });
    const ending = await endingPage.evaluate((line) => {
      const text = document.body.innerText || "";
      const nodes = [...document.querySelectorAll("[role='timer'], .countdown, [data-countdown]")];
      const tickingFlag = document.querySelector("[data-timer]");
      const typed = document.querySelector("[data-typed]");
      return {
        moment: (document.querySelector("[data-moment]") || {}).dataset ? document.querySelector("[data-moment]").dataset.moment : "",
        timerFlag: tickingFlag ? tickingFlag.getAttribute("data-timer") : "",
        nodes: nodes.length,
        typed: typed ? typed.getAttribute("data-typed") || "" : "",
        clock: /\b(time left|time is up|seconds left|countdown|60 new seconds)\b/i.test(text),
        line,
      };
    }, MASTER_LINE);
    endingOk = ending.moment === "ending"
      && ending.timerFlag === "0"
      && ending.nodes === 0
      && !ending.clock
      && ending.typed === MASTER_LINE
      && shown === MASTER_LINE;
    endingDetail = endingOk
      ? `typed ${MASTER_LINE}; data-timer is 0; no countdown`
      : `moment=${ending.moment} data-timer=${ending.timerFlag || "unset"} nodes=${ending.nodes} clock=${ending.clock} typed="${ending.typed}" shown="${shown}"`;
    const door = await endingPage.evaluate(() => /\b(door|house|skeleton|car)\s+keys?\b/i.test(document.body.innerText || ""));
    checks.push(result("no-door-key-dom", door ? "FAIL" : "PASS", door ? "visible door-key wording" : "no door-key wording on the ending screen"));
    const bodyTimer = await endingPage.evaluate(() => document.querySelectorAll("[role='timer'], .countdown, [data-countdown]").length);
    checks.push(result("no-timer-dom", bodyTimer === 0 ? "PASS" : "FAIL", bodyTimer === 0 ? "no countdown elements" : `${bodyTimer} countdown elements`));
  } catch (error) {
    endingDetail = error.message;
    checks.push(result("no-door-key-dom", "FAIL", "ending screen was not reached"));
    checks.push(result("no-timer-dom", "FAIL", "ending screen was not reached"));
  }
  checks.push(result("ending-no-countdown", endingOk ? "PASS" : "FAIL", endingDetail));
  const mediaOk = (mediaHits.balloon === 200 || mediaHits.balloon === 206)
    && (mediaHits.loop === 200 || mediaHits.loop === 206);
  checks.push(result(
    "map-media-loaded",
    mediaOk ? "PASS" : "FAIL",
    `balloon-map.webp HTTP ${mediaHits.balloon || "NOT FOUND"}, world-map-loop.mp4 HTTP ${mediaHits.loop || "NOT FOUND"}`,
  ));
  return checks;
}
