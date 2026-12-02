/** Shared checks for the oo-game-try QA runner. Pure functions only. */

export const LANGS = [
  "en", "ko", "zh-Hans", "ja", "es", "hi", "de", "vi",
  "pt-BR", "id", "fr", "ar", "tr", "it", "pl",
];

export const LRI = "\u2066";
export const PDI = "\u2069";

/** Greeting and friend-loop films SuperGrok is still making. */
export const EXPECTED_NO_FILM_PLACES = [
  "13-rio-de-janeiro",
  "14-denmark",
  "15-freeport",
  "16-lake-titicaca",
  "17-iceland",
  "19-chile",
  "20-oslo",
];

export const EXPECTED_NULL_SLOTS = EXPECTED_NO_FILM_PLACES.flatMap((folder) => [
  `${folder}/greeting`,
  `${folder}/friend-loop`,
]);

export const ACCEPTED_HISTORY = [
  "27-mexico/history-film",
  "28-berlin/history-film",
  "34-zurich/history-film",
  "35-cook-islands/history-film",
  "38-south-africa/history-film",
];

export const LESSON_ORDER = (() => {
  const order = [];
  for (let block = 0; block < 10; block += 1) {
    for (let n = 1; n <= 4; n += 1) order.push("L" + String(block * 4 + n).padStart(2, "0"));
    order.push("R" + String(block + 1).padStart(2, "0"));
  }
  return order;
})();

export const L20_MD5 = "795f7756ebd00672623cd597b84ac5eb";

export const TIMER_KEYS = ["ui.final.timer", "ui.final.timeout"];

export const HOME_ROW_KEYS = [
  "ui.start.title",
  "ui.start.bumps",
  "ui.start.home_row",
  "ui.start.thumbs",
  "ui.start.go_home",
  "ui.start.no_look",
];

const DOOR_KEY = /\b(?:door|house|skeleton|front[- ]door|car)\s+keys?\b|\bkeys?\s+to\s+the\s+(?:door|house)\b/i;
const WALK = /\bwalk(?:s|ed|ing)?\b/i;
const TIMER_TEXT = /\b(?:time left|time is up|seconds left|countdown)\b|60 new seconds|60-second/i;

export function stripIsolates(text) {
  return String(text == null ? "" : text).replaceAll(LRI, "").replaceAll(PDI, "");
}

/** A typed caption matches only after the Arabic isolates are removed. */
export function captionMatchesTyped(caption, typed) {
  return stripIsolates(caption) === String(typed);
}

export function sourceStripsIsolates(source) {
  const text = String(source || "");
  const mentions = text.includes(LRI) || text.includes("\\u2066") || text.includes("2066") || text.includes("U+2066");
  const strips = /replaceAll\s*\(\s*(?:LRI|["']\\u2066["']|["']\u2066["'])/.test(text)
    || /replace\(\s*\/\\u2066/.test(text)
    || /replace\(\s*\/\[[^\]]*(?:\\u2066|\u2066)[^\]]*(?:\\u2069|\u2069)/.test(text)
    || text.includes("stripIsolate")
    || text.includes("stripBidi")
    || text.includes("stripIsolates");
  return { mentions, strips, ok: mentions && strips };
}

/**
 * Teacher, the review films, and the game-try voices and films have landed.
 * A 404 for any of them is a failure. This stays so older callers still have
 * a function to ask.
 */
export function pendingReason() {
  return "";
}

/**
 * A clips.json or voice-map.json url, as the story page would request it.
 * The page lives at /oo-game-try/, so ../oo-lessons-try/ and ../oslo-try/
 * resolve on the same host as the operation-override paths.
 */
export function resolveListedUrl(url) {
  const value = String(url || "");
  if (/^https?:\/\//.test(value)) return value;
  if (value.startsWith("../") || value.startsWith("./") || value.startsWith("/")) {
    return new URL(value, "https://mrjkorea.github.io/oo-game-try/index.html").href;
  }
  return value;
}

export const MAP_MEDIA = [
  "https://mrjkorea.github.io/operation-override-media/game-try/sprites/balloon-map.webp",
  "https://mrjkorea.github.io/operation-override-media/game-try/map/world-map-loop.mp4",
];

export const REVIEW_FILMS = [
  "https://mrjkorea.github.io/operation-override-media/game-try/lessons/review/zap-transfer.mp4",
  "https://mrjkorea.github.io/operation-override-media/game-try/lessons/review/explode-pop.mp4",
  "https://mrjkorea.github.io/operation-override-media/game-try/lessons/review/rebuild.mp4",
];

export const MASTER_LINE = "SUDO OVERRIDE SHUT DOWN ALL ROGUE AI NETWORKS NOW";

export function doorKeyHits(text) {
  const hits = [];
  const lines = String(text || "").split(/\n/);
  lines.forEach((line, index) => {
    if (DOOR_KEY.test(line)) hits.push({ line: index + 1, text: line.trim().slice(0, 180) });
  });
  return hits;
}

export function walkHits(text) {
  const hits = [];
  String(text || "").split(/\n/).forEach((line, index) => {
    if (WALK.test(line)) hits.push({ line: index + 1, text: line.trim().slice(0, 180) });
  });
  return hits;
}

export function timerHits(text) {
  const hits = [];
  String(text || "").split(/\n/).forEach((line, index) => {
    if (TIMER_TEXT.test(line)) hits.push({ line: index + 1, text: line.trim().slice(0, 180) });
  });
  return hits;
}

/** Travel between countries. A greeting that says "walk down my street" is not this. */
export function isTravelCaption(lineId, section, text) {
  const id = String(lineId || "");
  const sec = String(section || "");
  const body = String(text || "");
  if (/map|flight|balloon|travel/.test(id) || sec === "map" || sec === "travel") return true;
  if (/\bballoon\b/i.test(body) && WALK.test(body)) return true;
  if (/long walk ahead|we walk\b|you walk\b|safe walking/i.test(body)) return true;
  return false;
}

export function r01FollowsL04(ids) {
  const list = Array.isArray(ids) ? ids : [];
  const at = list.indexOf("L04");
  if (at < 0) return { found: false, next: "" };
  return { found: true, next: list[at + 1] || "", ok: list[at + 1] === "R01" };
}

export function nullFilmSlots(clips) {
  const films = clips && clips.films ? clips.films : {};
  return Object.keys(films).filter((key) => films[key] == null);
}

export function urlMatchesNullSlot(url, clips) {
  const path = decodeURIComponent(String(url || "").split("?")[0]).toLowerCase();
  return nullFilmSlots(clips).some((slot) => {
    const parts = slot.split("/");
    const folder = (parts[0] || "").toLowerCase();
    const kind = (parts[1] || parts[0] || "").toLowerCase();
    return folder && kind && path.includes(folder) && path.includes(kind);
  });
}

export function unexpectedNullSlots(clips) {
  const allowed = new Set(EXPECTED_NULL_SLOTS);
  return nullFilmSlots(clips).filter((slot) => !allowed.has(slot));
}

export function missingExpectedNulls(clips) {
  const have = new Set(nullFilmSlots(clips));
  return EXPECTED_NULL_SLOTS.filter((slot) => !have.has(slot));
}

/**
 * Same candidate order as oo-lessons-try/player.js assetCandidates.
 * The first candidate is the URL the player puts on the element.
 */
export function playerCandidates(url) {
  if (!url) return [];
  const clean = String(url).replace(/^\//, "");
  if (clean.startsWith("pictures/") || clean.startsWith("review/") || clean.startsWith("data/")) return [clean];
  const tryFirst = /^(voice|harper|sounds)\//;
  if (clean.startsWith("../oslo-try/")) {
    const rest = clean.slice("../oslo-try/".length);
    if (tryFirst.test(rest)) return [rest, clean];
    return [clean];
  }
  if (clean.startsWith("../") || clean.startsWith("http://") || clean.startsWith("https://")) return [clean];
  if (tryFirst.test(clean)) return [clean, `../oslo-try/${clean}`];
  return [`../oslo-try/${clean}`];
}

export function playerSrc(url) {
  const list = playerCandidates(url);
  return list.length ? list[0] : "";
}

/** Resolve a player-relative URL against oo-game-try/lessons/. */
export function lessonsFolderUrl(relative) {
  const base = "/oo-game-try/lessons/";
  if (!relative) return "";
  if (/^https?:\/\//.test(relative)) return relative;
  const parts = (base + relative).split("/");
  const out = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return `/${out.join("/")}`;
}

export function typedKeys(line) {
  const keys = [];
  const list = Array.isArray(line) ? line : [];
  for (const tok of list) {
    if (typeof tok === "string") {
      if (tok === " " || tok === "Shift" || tok === "?" || tok === "." || tok === "Enter") keys.push(tok);
      else keys.push(...tok.split(""));
      continue;
    }
    if (!tok || typeof tok !== "object") continue;
    if (tok.t === "os") {
      const n = Number(tok.n) || 0;
      for (let i = 0; i < n; i += 1) keys.push(String(tok.key || ""));
      continue;
    }
    if (tok.t === "word" && typeof tok.w === "string") {
      keys.push(...tok.w.split(""));
      continue;
    }
    if (tok.t === "space") {
      keys.push(" ");
      continue;
    }
    if (typeof tok.key === "string") keys.push(tok.key);
    else if (typeof tok.ch === "string") keys.push(tok.ch);
  }
  return keys;
}

export function stageTypedKeys(lesson, stageId) {
  const stages = lesson && Array.isArray(lesson.stages) ? lesson.stages : [];
  const stage = stages.find((item) => item && item.id === stageId) || stages[0];
  if (!stage || !Array.isArray(stage.lines)) return [];
  return stage.lines.flatMap((line) => typedKeys(line));
}

export function lessonAllowsShift(id) {
  if (String(id).startsWith("L")) return Number(String(id).slice(1)) >= 37;
  return id === "R10";
}

export function lessonAllowsPeriod(id) {
  if (String(id).startsWith("L")) return Number(String(id).slice(1)) >= 13;
  return String(id).startsWith("R") && Number(String(id).slice(1)) >= 4;
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const source = String(text || "");
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"') {
        if (source[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") cell += ch;
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  const header = rows[0] || [];
  return rows.slice(1).filter((cells) => cells.some((value) => value.length > 0)).map((cells) => {
    const record = {};
    header.forEach((name, index) => {
      record[name] = cells[index] || "";
    });
    return record;
  });
}

/** Steal lines live on the greeting film: snatch at 3000ms, the next line at 5000ms. */
export function greetingCueProblems(csvText) {
  const rows = parseCsv(csvText).filter((row) => row.flags !== "PHONE-ONLY");
  const sections = [...new Set(rows.map((row) => row.section).filter((section) => /^\d{2}-[a-z0-9-]+$/.test(section || "")))].sort();
  const problems = [];
  if (sections.length !== 40) problems.push(`expected 40 place sections, saw ${sections.length}`);
  for (const section of sections) {
    const lines = rows.filter((row) => row.section === section);
    const greet = lines.find((row) => String(row.line_id || "").endsWith(".greet.01"));
    const snatch = lines.find((row) => String(row.line_id || "").endsWith(".arrive.01"));
    const next = lines.find((row) => String(row.line_id || "").endsWith(".arrive.02"));
    const after = lines.find((row) => String(row.line_id || "").endsWith(".arrive.03"));
    const greetingScene = `${section}/greeting`;
    if (!greet || greet.scene_file !== greetingScene) problems.push(`${section} greet.01 is not on ${greetingScene}`);
    if (!snatch || snatch.scene_file !== greetingScene || Number(snatch.at_ms) !== 3000) problems.push(`${section} arrive.01 must be on the greeting film at 3000ms`);
    if (!next || next.scene_file !== greetingScene || Number(next.at_ms) !== 5000) problems.push(`${section} arrive.02 must be on the greeting film at 5000ms`);
    if (!after || after.scene_file !== greetingScene) problems.push(`${section} arrive.03 is not on ${greetingScene}`);
    const onArrival = lines.filter((row) => String(row.scene_file || "").endsWith("/arrival"));
    if (onArrival.length) problems.push(`${section} still has ${onArrival.length} lines on the arrival film`);
  }
  return problems;
}

export function arrivalFilmIsSilent(mainSource, momentSource) {
  const main = String(mainSource || "");
  const moment = String(momentSource || "");
  return main.includes('playLines([], "arrival"')
    && main.includes("greetingLines(")
    && moment.includes("waitForFilmTime")
    && moment.includes("options.lines.length === 0");
}
