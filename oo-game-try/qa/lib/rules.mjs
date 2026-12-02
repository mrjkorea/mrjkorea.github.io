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
 * Files still being made. A 404 for one of these is pending, not a failure.
 * Greeting and friend films, and HAL 3 / Harper / balloon voice files, are
 * being pushed to operation-override-media/game-try/. teacher.js is agent 08.
 * The three review films are lessons/review/zap-transfer, explode-pop, rebuild.
 */
export function pendingReason(url) {
  const path = decodeURIComponent(String(url || "").split("?")[0]);
  if (/\/teacher\/teacher\.js$/.test(path)) return "teacher.js is still coming (agent 08)";
  if (/\/review\/(?:zap-transfer|explode-pop|rebuild)\.(?:mp4|webm|mov)$/.test(path)) return "review film is still coming";
  if (/operation-override-media\/game-try\//.test(path)) {
    if (/greeting|friend/.test(path)) return "greeting or friend film is still being pushed to operation-override-media";
    if (/\.(?:mp3|wav|m4a|ogg)$/.test(path)) return "voice file is still being pushed to operation-override-media";
  }
  return "";
}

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
