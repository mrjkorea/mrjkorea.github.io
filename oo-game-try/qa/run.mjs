import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectLessonAssets, lessonResolver, probeAssets } from "./lib/assets.mjs";
import { loadClips, runBrowserChecks } from "./lib/browser.mjs";
import { listedMedia, probeUrls } from "./lib/media.mjs";
import {
  ACCEPTED_HISTORY,
  HOME_ROW_KEYS,
  LANGS,
  LESSON_ORDER,
  MAP_MEDIA,
  REVIEW_FILMS,
  TIMER_KEYS,
  doorKeyHits,
  isTravelCaption,
  lessonAllowsPeriod,
  lessonAllowsShift,
  arrivalFilmIsSilent,
  greetingCueProblems,
  nullFilmSlots,
  r01FollowsL04,
  sourceStripsIsolates,
  stageTypedKeys,
  typedKeys,
  unexpectedNullSlots,
  walkHits,
} from "./lib/rules.mjs";
import { prepareScratch } from "./lib/scratch.mjs";
import { startServer } from "./lib/server.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const reportPath = path.join(here, "REPORT.md");
const detailPath = path.join(here, "last-run.json");

function run(cmd, args, cwd) {
  return new Promise((resolve) => {
    execFile(cmd, args, { cwd, maxBuffer: 20 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({
        code: err ? err.code || 1 : 0,
        out: `${stdout || ""}${stderr || ""}`.trim(),
      });
    });
  });
}

function runBuffer(cmd, args) {
  return new Promise((resolve) => {
    execFile(cmd, args, { encoding: "buffer", maxBuffer: 20 * 1024 * 1024 }, (err, stdout) => {
      resolve({ code: err ? 1 : 0, buf: stdout || Buffer.alloc(0) });
    });
  });
}

function exists(root, rel) {
  return fs.existsSync(path.join(root, rel));
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function walkFiles(dir, skip = new Set()) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    if (skip.has(name)) continue;
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) out.push(...walkFiles(full, skip));
    else out.push(full);
  }
  return out;
}

function findLines(file, pattern) {
  const text = fs.readFileSync(file, "utf8");
  const hits = [];
  text.split("\n").forEach((line, index) => {
    if (pattern.test(line)) hits.push({ line: index + 1, text: line.trim().slice(0, 180) });
  });
  return hits;
}

function check(id, status, detail) {
  return { id, status, detail };
}

function shellFiles(root) {
  const base = path.join(root, "oo-game-try");
  return walkFiles(base, new Set(["qa", "node_modules"])).filter((file) => {
    const rel = path.relative(base, file);
    if (rel.startsWith(`content${path.sep}locale${path.sep}`)) return false;
    if (rel.startsWith(`lessons${path.sep}data${path.sep}`)) return false;
    return /\.(js|mjs|html|css)$/.test(file);
  });
}

function scanKeys(root, keys) {
  const hits = [];
  for (const file of shellFiles(root)) {
    const text = fs.readFileSync(file, "utf8");
    for (const key of keys) {
      const at = text.indexOf(key);
      if (at < 0) continue;
      const line = text.slice(0, at).split("\n").length;
      hits.push(`${path.relative(root, file)}:${line} ${key}`);
    }
  }
  return hits;
}

function lessonKeyAudit(dataDir) {
  const badShift = [];
  const badPeriod = [];
  const l01 = [];
  if (!fs.existsSync(dataDir)) return { badShift, badPeriod, l01, missing: true };
  for (const name of fs.readdirSync(dataDir)) {
    if (!/^[LR]\d{2}\.json$/.test(name)) continue;
    const id = name.slice(0, 3);
    const lesson = readJson(path.join(dataDir, name));
    const stages = Array.isArray(lesson.stages) ? lesson.stages : [];
    for (const stage of stages) {
      if (!stage || !Array.isArray(stage.lines)) continue;
      const keys = stage.lines.flatMap((line) => typedKeys(line));
      if (!lessonAllowsShift(id) && keys.some((key) => key === "Shift" || key === "?")) {
        badShift.push(`${id} ${stage.id || stage.name}`);
      }
      if (!lessonAllowsPeriod(id) && keys.includes(".")) badPeriod.push(`${id} ${stage.id || stage.name}`);
    }
    if (id === "L01") {
      const meet = stageTypedKeys(lesson, "meet");
      const odd = [...new Set(meet.filter((key) => key !== "f" && key !== " "))];
      if (odd.length) l01.push(`Meet the key also types ${odd.join(", ")}`);
      else l01.push(`Meet the key types only f and space (${meet.length} keys)`);
    }
  }
  return { badShift, badPeriod, l01, missing: false };
}

function travelWalks(root) {
  const hits = [];
  const enJson = path.join(root, "oo-game-try/content/locale/en.json");
  if (fs.existsSync(enJson)) {
    const lines = readJson(enJson);
    for (const [id, text] of Object.entries(lines)) {
      if (isTravelCaption(id, "", text) && /\bwalk(?:s|ed|ing)?\b/i.test(text)) hits.push(`en.json ${id}: ${text}`);
    }
  }
  const csv = path.join(root, "oo-game-try/content/script/en.csv");
  if (fs.existsSync(csv)) {
    const text = fs.readFileSync(csv, "utf8");
    const rows = parseCsv(text);
    for (const row of rows) {
      if (isTravelCaption(row.line_id, row.section, row.text) && /\bwalk(?:s|ed|ing)?\b/i.test(row.text || "")) {
        hits.push(`en.csv ${row.line_id}: ${row.text}`);
      }
    }
  }
  return hits;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i += 1; }
        else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (ch !== "\r") cell += ch;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  const header = rows[0] || [];
  return rows.slice(1).filter((cells) => cells.some((value) => value.length > 0)).map((cells) => {
    const record = {};
    header.forEach((name, index) => { record[name] = cells[index] || ""; });
    return record;
  });
}

function doorKeys(root) {
  const hits = [];
  const files = [
    "oo-game-try/content/locale/en.json",
    "oo-game-try/content/locale/en.ui.json",
    "oo-game-try/content/script/en.csv",
  ];
  for (const rel of files) {
    const file = path.join(root, rel);
    if (!fs.existsSync(file)) continue;
    for (const hit of doorKeyHits(fs.readFileSync(file, "utf8"))) {
      hits.push(`${rel}:${hit.line} ${hit.text}`);
    }
  }
  for (const file of shellFiles(root)) {
    if (/\.test\.(mjs|js)$/.test(file)) continue;
    for (const hit of doorKeyHits(fs.readFileSync(file, "utf8"))) {
      if (/never a door key|not a door key|no door key|door key or a house key/i.test(hit.text)) continue;
      hits.push(`${path.relative(root, file)}:${hit.line} ${hit.text}`);
    }
  }
  return hits;
}

function enCsvDependents(root) {
  const hits = [];
  const base = path.join(root, "oo-game-try");
  for (const file of walkFiles(base, new Set(["qa", "node_modules"]))) {
    if (!/\.(js|mjs|html|css|md|json)$/.test(file)) continue;
    const rel = path.relative(root, file);
    if (rel.endsWith("voice-map.test.mjs") || rel.endsWith(`${path.sep}voice${path.sep}README.md`) || rel.endsWith("locale/README.md")) continue;
    const text = fs.readFileSync(file, "utf8");
    const at = text.indexOf("en.csv");
    if (at < 0) continue;
    hits.push(`${rel}:${text.slice(0, at).split("\n").length}`);
  }
  return hits;
}

function playerSources(root) {
  const dir = path.join(root, "oo-game-try/lessons");
  if (!fs.existsSync(dir)) return [];
  const names = new Set(["play.html", "player.js", "engine.js", "lesson.js"]);
  return walkFiles(dir).filter((file) => names.has(path.basename(file)));
}

async function browserSelfTest() {
  const { chromium } = await import("playwright");
  const server = await startServer(path.join(here, "fixtures/good"));
  try {
    const out = await runBrowserChecks({
      origin: server.origin,
      clips: loadClips(path.join(here, "fixtures/good")),
      chromium,
      budgetMs: 12000,
    });
    const failed = out.checks.filter((item) => item.status !== "PASS");
    return { ok: failed.length === 0, checks: out.checks, failed };
  } finally {
    await server.close();
  }
}

function clipAudit(root) {
  const file = path.join(root, "oo-game-try/content/clips.json");
  const stillsFile = path.join(root, "oo-game-try/content/stills.json");
  if (!fs.existsSync(file)) return { status: "NOT FOUND", detail: "oo-game-try/content/clips.json" };
  const clips = readJson(file);
  const unexpected = unexpectedNullSlots(clips);
  const films = clips.films || {};
  const stills = clips.stills || {};
  const noStill = Object.keys(films).filter((key) => {
    const still = stills[key];
    if (Array.isArray(still)) return still.length === 0;
    return typeof still !== "string" || !still;
  });
  const accepted = Object.entries(films).filter(([, film]) => film && film.accepted).map(([key]) => key).sort();
  const acceptedOk = accepted.join(",") === [...ACCEPTED_HISTORY].sort().join(",");
  const empty = Object.entries(films).filter(([, film]) => !film || !film.url);
  const problems = [];
  if (empty.length) problems.push(`${empty.length} empty film slots: ${empty.slice(0, 12).map(([key]) => key).join(", ")}`);
  if (unexpected.length) problems.push(`unexpected null films: ${unexpected.join(", ")}`);
  if (noStill.length) problems.push(`film slots with no still: ${noStill.slice(0, 12).join(", ")}`);
  if (!acceptedOk) problems.push(`accepted films are ${accepted.join(", ") || "none"}`);
  if (!fs.existsSync(stillsFile)) problems.push("stills.json NOT FOUND");
  const detail = problems.length
    ? problems.join("; ")
    : `${Object.keys(films).length}-slot map. ${empty.length} empty film slots. Accepted history: ${accepted.join(", ") || "none"}.`;
  return { status: problems.length ? "FAIL" : "PASS", detail, clips };
}

function contractAudit(root) {
  const required = [
    "oo-game-try/index.html",
    "oo-game-try/content/clips.json",
    "oo-game-try/content/stills.json",
    "oo-game-try/content/voice-map.json",
    "oo-game-try/content/script/en.csv",
    "oo-game-try/lessons/play.html",
    "oo-game-try/teacher/teacher.js",
    "oo-game-try/map/map.js",
    "oo-game-try/LICENSES.md",
    "oo-game-try/README.md",
    "oo-game-try/BUILD-NOTES.md",
  ];
  const missing = required.filter((rel) => !exists(root, rel));
  const gameDir = exists(root, "oo-game-try/game");
  if (!gameDir) missing.push("oo-game-try/game/");
  const worksheet = exists(root, "oo-game-try/worksheet");
  if (!worksheet) missing.push("oo-game-try/worksheet/");
  return missing;
}

function renderReport(model) {
  const lines = [];
  lines.push("# oo-game-try QA report");
  lines.push("");
  lines.push(`- Ran: ${model.when}`);
  lines.push(`- QA branch: \`${model.branch}\` @ \`${model.qaSha || "uncommitted"}\``);
  lines.push(`- Scratch base: \`origin/main\` @ \`${model.base}\``);
  lines.push(`- Scratch HEAD: \`${model.head}\``);
  lines.push(`- Live \`operation-override/\` index md5: \`${model.liveMd5}\` (required \`65a33891fcfc60b8e81198f0a208a23e\`)`);
  lines.push(`- Deployed game: ${model.deployed}`);
  lines.push(`- Harness self-test: ${model.selfTest.ok ? "PASS" : "FAIL"}`);
  lines.push("");
  lines.push("## Scratch merges");
  lines.push("");
  if (!model.merges.length) lines.push("No `cursor/oo-game-try-*` branches were on origin.");
  for (const merge of model.merges) {
    lines.push(`- \`${merge.branch}\` ${merge.sha ? `\`${merge.sha}\` ` : ""}${merge.result}`);
  }
  lines.push("");
  lines.push("## Checks");
  lines.push("");
  lines.push("| Check | Result | Detail |");
  lines.push("| --- | --- | --- |");
  for (const item of model.checks) {
    const detail = String(item.detail || "").replace(/\|/g, "\\|").replace(/\n/g, "<br>");
    lines.push(`| ${item.id} | ${item.status} | ${detail} |`);
  }
  lines.push("");
  lines.push("## Lesson asset 404s from oo-game-try/lessons/");
  lines.push("");
  lines.push(model.assetSummary);
  lines.push("");
  if (model.assetSamples.length) {
    lines.push("| Request | Stored path | Example | On disk elsewhere |");
    lines.push("| --- | --- | --- | --- |");
    for (const item of model.assetSamples) {
      lines.push(`| \`${item.request}\` | \`${item.stored}\` | ${item.example} | ${item.onDisk.join("<br>") || "NOT FOUND"} |`);
    }
    lines.push("");
  }
  lines.push("## Pending");
  lines.push("");
  if (!model.pending.length) lines.push("Nothing was waiting on another agent.");
  for (const item of model.pending) lines.push(`- ${item}`);
  lines.push("");
  lines.push("## Placeholders");
  lines.push("");
  lines.push(model.placeholders);
  lines.push("");
  lines.push("## Missing files and URLs");
  lines.push("");
  for (const item of model.missing) lines.push(`- ${item}`);
  lines.push("");
  lines.push("## Impossible or not checked live");
  lines.push("");
  for (const item of model.impossible) lines.push(`- ${item}`);
  lines.push("");
  lines.push("## Other agents' tests");
  lines.push("");
  for (const item of model.otherTests) {
    lines.push(`- ${item.name}: ${item.code === 0 ? "PASS" : "FAIL"} (${item.code})`);
    if (item.code !== 0) lines.push("");
    if (item.code !== 0) lines.push("```");
    if (item.code !== 0) lines.push(item.out.split("\n").slice(0, 40).join("\n") || "(no output)");
    if (item.code !== 0) lines.push("```");
  }
  lines.push("");
  return `${lines.join("\n")}\n`;
}

async function main() {
  const selfOnly = process.argv.includes("--self-test");
  const selfTest = await browserSelfTest();
  if (selfOnly) {
    if (!selfTest.ok) {
      for (const item of selfTest.failed) console.error(`FAIL ${item.id}: ${item.detail}`);
      process.exit(1);
    }
    console.log(`self-test ok (${selfTest.checks.length} checks)`);
    return;
  }

  const scratchDest = "/tmp/oo-qa-scratch";
  const scratch = await prepareScratch(repo, scratchDest, { mergeOpen: process.argv.includes("--merge-open") });
  const checks = [];
  const missing = [];
  const impossible = [];

  const live = await runBuffer("curl", ["-s", "https://mrjkorea.github.io/operation-override/"]);
  const liveMd5 = live.code === 0 && live.buf.length
    ? crypto.createHash("md5").update(live.buf).digest("hex")
    : "NOT FOUND";
  checks.push(check(
    "live-index-md5",
    liveMd5 === "65a33891fcfc60b8e81198f0a208a23e" ? "PASS" : "FAIL",
    liveMd5,
  ));

  const contractMissing = contractAudit(scratch.dir);
  checks.push(check(
    "contract-files",
    contractMissing.length ? "FAIL" : "PASS",
    contractMissing.length ? `NOT FOUND: ${contractMissing.join(", ")}` : "shell, content, lessons player, teacher, map, and notes are present",
  ));
  for (const rel of contractMissing) missing.push(`${rel} NOT FOUND`);
  const pending = [];

  const fixes = "oo-game-try/art-fixes/fixes.json";
  if (!exists(scratch.dir, fixes)) {
    checks.push(check("art-fixes", "NOT FOUND", "oo-game-try/art-fixes/fixes.json was not in the tree. Clip URLs were not rewritten. Expected until the art agent lands."));
    missing.push("oo-game-try/art-fixes/fixes.json NOT FOUND");
  } else {
    checks.push(check("art-fixes", "PASS", "art-fixes/fixes.json is present"));
  }

  const clips = clipAudit(scratch.dir);
  checks.push(check("clips-null-slots", clips.status, clips.detail));
  const cueFile = path.join(scratch.dir, "oo-game-try/content/script/en.csv");
  const cueProblems = fs.existsSync(cueFile) ? greetingCueProblems(fs.readFileSync(cueFile, "utf8")) : ["en.csv NOT FOUND"];
  checks.push(check(
    "greeting-cues-script",
    cueProblems.length ? "FAIL" : "PASS",
    cueProblems.length
      ? cueProblems.slice(0, 8).join("; ")
      : "all 40 places play greet.01 then the snatch at 3000ms and the next line at 5000ms on the greeting film. No line uses an arrival scene file.",
  ));
  const mainSource = exists(scratch.dir, "oo-game-try/game/shell/src/main.ts")
    ? fs.readFileSync(path.join(scratch.dir, "oo-game-try/game/shell/src/main.ts"), "utf8")
    : "";
  const momentSource = exists(scratch.dir, "oo-game-try/game/shell/src/moment.ts")
    ? fs.readFileSync(path.join(scratch.dir, "oo-game-try/game/shell/src/moment.ts"), "utf8")
    : "";
  const silentSource = arrivalFilmIsSilent(mainSource, momentSource);
  checks.push(check(
    "arrival-silent-source",
    silentSource ? "PASS" : "FAIL",
    silentSource
      ? "The arrival beat plays its film with no lines. Greeting lines wait for the film clock."
      : "NOT FOUND: playLines([], \"arrival\"), greetingLines, and waitForFilmTime",
  ));

  const localeDir = path.join(scratch.dir, "oo-game-try/content/locale");
  const localeMissing = LANGS.flatMap((lang) => ["", ".ui", ".fallback"].map((kind) => `${lang}${kind}.json`))
    .filter((name) => !fs.existsSync(path.join(localeDir, name)));
  checks.push(check(
    "locale-files",
    localeMissing.length ? "FAIL" : "PASS",
    localeMissing.length ? `NOT FOUND: ${localeMissing.join(", ")}` : "15 languages have line, ui, and fallback files",
  ));

  const enUi = path.join(localeDir, "en.ui.json");
  if (fs.existsSync(enUi)) {
    const ui = readJson(enUi);
    const timerPresent = TIMER_KEYS.every((key) => typeof ui[key] === "string" && ui[key]);
    checks.push(check(
      "timer-keys-exist-but-hidden",
      timerPresent ? "PASS" : "FAIL",
      timerPresent
        ? "ui.final.timer and ui.final.timeout are in the locale files. They must not be rendered."
        : "timer keys missing from en.ui.json",
    ));
    const notice = ui["ui.notice.test"] || "";
    checks.push(check(
      "test-notice-string",
      /^TEST\./.test(notice) ? "PASS" : "FAIL",
      notice ? `en.ui.json ui.notice.test = ${notice}` : "ui.notice.test NOT FOUND",
    ));
  }

  const shellText = [
    "oo-game-try/index.html",
    "oo-game-try/game/shell/src/main.ts",
    "oo-game-try/lessons/player.js",
  ].map((rel) => (exists(scratch.dir, rel) ? fs.readFileSync(path.join(scratch.dir, rel), "utf8") : "")).join("\n");
  const timerCalls = [
    'p(u(),"ui.final.timer"',
    'p(u(),"ui.final.timeout"',
    't(messages(), "ui.final.timer"',
    't(messages(), "ui.final.timeout"',
  ].filter((needle) => shellText.includes(needle));
  const finalSafe = shellText.includes("ui.final.shown") && shellText.includes('dataset.timer="0"');
  const playerHides = shellText.includes("HIDDEN_UI") && shellText.includes('"ui.final.timer"');
  checks.push(check(
    "timer-not-referenced",
    timerCalls.length || !finalSafe ? "FAIL" : "PASS",
    timerCalls.length
      ? `rendered: ${timerCalls.join(", ")}`
      : `The final screen uses ui.final.shown and data-timer="0". ${playerHides ? "lessons/player.js showUi returns nothing for ui.final.timer and ui.final.timeout." : "The strings stay in the locale table."}`,
  ));
  const playsHomeRow = shellText.includes('P(R,"start")') || shellText.includes("P(R,'start')") || shellText.includes('linesIn(script, "start"');
  checks.push(check(
    "no-home-row-gate",
    playsHomeRow ? "FAIL" : "PASS",
    playsHomeRow
      ? "the shell plays the start / home-row section before France"
      : "The old home-row lines stay in the embedded script and locale table. No call plays section start. France is the first place.",
  ));

  const players = playerSources(scratch.dir);
  if (!players.length) {
    checks.push(check(
      "arabic-isolate-strip",
      "NOT FOUND",
      "oo-game-try/lessons player is not in this tree, so nothing strips U+2066/U+2069 before a caption is compared with typed keys. Locale ar.json does wrap Latin runs.",
    ));
    missing.push("oo-game-try/lessons/play.html NOT FOUND");
  } else {
    const sources = players.map((file) => ({ file, text: fs.readFileSync(file, "utf8") }));
    const ok = sources.some((item) => sourceStripsIsolates(item.text).ok);
    const where = sources.map((item) => path.relative(scratch.dir, item.file)).join(", ");
    checks.push(check(
      "arabic-isolate-strip",
      ok ? "PASS" : "FAIL",
      ok ? `strip found in ${where}` : `player files do not strip U+2066/U+2069: ${where}`,
    ));
  }

  const csv = "oo-game-try/content/script/en.csv";
  const dependents = enCsvDependents(scratch.dir);
  if (!exists(scratch.dir, csv)) {
    checks.push(check(
      "en-csv",
      dependents.length ? "FAIL" : "NOT FOUND",
      dependents.length
        ? `en.csv is missing and these files name it: ${dependents.join(", ")}`
        : "en.csv is not on this tree. No shell or player file depends on it. It is on the open script-voice branch when that branch has not been merged.",
    ));
    missing.push("oo-game-try/content/script/en.csv NOT FOUND");
  } else {
    checks.push(check(
      "en-csv",
      "PASS",
      `present. Dependents outside the voice notes and voice test: ${dependents.join(", ") || "none"}`,
    ));
  }
  if (!exists(scratch.dir, "oo-game-try/content/voice-map.json")) missing.push("oo-game-try/content/voice-map.json NOT FOUND");

  const dataDir = path.join(scratch.dir, "oo-game-try/lessons/data");
  const keys = lessonKeyAudit(dataDir);
  checks.push(check(
    "shift-question-from-l37",
    keys.missing ? "NOT FOUND" : keys.badShift.length ? "FAIL" : "PASS",
    keys.missing ? "lessons/data NOT FOUND" : keys.badShift.length ? keys.badShift.join(", ") : "Shift and ? are only in L37–L40 and R10",
  ));
  checks.push(check(
    "period-from-l13",
    keys.missing ? "NOT FOUND" : keys.badPeriod.length ? "FAIL" : "PASS",
    keys.missing ? "lessons/data NOT FOUND" : keys.badPeriod.length ? keys.badPeriod.join(", ") : "period is only from L13 and from R04",
  ));
  checks.push(check(
    "l01-meet-keys-static",
    keys.l01.length ? (keys.l01[0].includes("only f and space") ? "PASS" : "FAIL") : "NOT FOUND",
    keys.l01[0] || "L01.json NOT FOUND",
  ));
  const order = r01FollowsL04(LESSON_ORDER);
  checks.push(check(
    "r01-after-l04-data",
    order.ok ? "PASS" : "FAIL",
    order.ok ? "lesson order is L01 L02 L03 L04 R01 …" : `next after L04 is ${order.next || "NOT FOUND"}`,
  ));

  const walks = travelWalks(scratch.dir);
  checks.push(check(
    "no-walk-in-travel-text",
    walks.length ? "FAIL" : "PASS",
    walks.length ? walks.slice(0, 12).join(" | ") : "travel lines in en.json / en.csv do not say walk. Street greetings that say walk are not travel.",
  ));
  const doors = doorKeys(scratch.dir);
  checks.push(check(
    "no-door-key-words",
    doors.length ? "FAIL" : "PASS",
    doors.length ? doors.slice(0, 12).join(" | ") : "no door, house, skeleton, or car key wording",
  ));

  const l20File = path.join(dataDir, "L20.json");
  if (!fs.existsSync(l20File)) {
    checks.push(check("l20-byte-identical", "NOT FOUND", "oo-game-try/lessons/data/L20.json"));
  } else {
    const md5 = crypto.createHash("md5").update(fs.readFileSync(l20File)).digest("hex");
    const oslo = path.join(scratch.dir, "oo-lessons-try/data/L20.json");
    const same = fs.existsSync(oslo) && fs.readFileSync(oslo).equals(fs.readFileSync(l20File));
    checks.push(check(
      "l20-byte-identical",
      md5 === "795f7756ebd00672623cd597b84ac5eb" && same ? "PASS" : "FAIL",
      `md5 ${md5}; byte match with oo-lessons-try/data/L20.json: ${same}. This run did not edit it.`,
    ));
  }

  const readRel = (rel) => (exists(scratch.dir, rel) ? fs.readFileSync(path.join(scratch.dir, rel), "utf8") : "");
  const placeLoop = readRel("oo-game-try/game/shell/src/main.ts");
  const mapFly = readRel("oo-game-try/game/shell/src/map-fly.ts");
  const storyProgress = readRel("oo-game-try/game/shell/src/progress.ts");
  const teacherStub = readRel("oo-game-try/game/shell/src/teacher.ts");
  const mapJs = readRel("oo-game-try/map/map.js");
  const callsFly = placeLoop.includes("await flyTo(host(), fromId, id, progress.doneIds");
  checks.push(check(
    "shell-calls-flyto-source",
    callsFly ? "PASS" : "FAIL",
    callsFly
      ? "game/shell/src/main.ts playPlace calls flyTo on the fly beat (home to L01, then each next lesson)."
      : "game/shell/src/main.ts does not call flyTo between places",
  ));
  const teacherJs = readRel("oo-game-try/teacher/teacher.js");
  const sharedKey = 'oo-game-try-progress-v1';
  const shellShares = storyProgress.includes(`PROGRESS_KEY = "${sharedKey}"`)
    && storyProgress.includes("doneIds")
    && storyProgress.includes("finished")
    && storyProgress.includes("checked");
  const shellPassesVisited = mapFly.includes("visited: [...doneIds]");
  const shellOpensNext = placeLoop.includes("markFinished");
  const mapReadsList = mapJs.includes(`PROGRESS_KEY = "${sharedKey}"`)
    && mapJs.includes("data?.doneIds")
    && mapJs.includes("data?.visited")
    && mapJs.includes("data?.stamps")
    && mapJs.includes("oo-stamp");
  const teacherShares = teacherJs.includes(`STORAGE_KEY = "${sharedKey}"`)
    && teacherJs.includes("doneIds")
    && teacherJs.includes("finished")
    && teacherJs.includes("checked")
    && teacherStub.includes(`TEACHER_PROGRESS_KEY = "${sharedKey}"`);
  const lockOffOpens = teacherJs.includes("if (progress.lock) return !!progress.checked[id]")
    && teacherJs.includes("progress.finished[id] || progress.checked[id]");
  const agree = shellShares && shellPassesVisited && shellOpensNext && mapReadsList && teacherShares && lockOffOpens;
  const missingParts = [
    shellShares ? "" : "shell progress record",
    shellPassesVisited ? "" : "flyTo visited list",
    shellOpensNext ? "" : "markFinished",
    mapReadsList ? "" : "map read of doneIds and stamps",
    teacherShares ? "" : "teacher record",
    lockOffOpens ? "" : "lock-off opens the next place",
  ].filter(Boolean);
  checks.push(check(
    "progress-format",
    !mapJs || !placeLoop || !teacherJs ? "NOT FOUND" : agree ? "PASS" : "FAIL",
    agree
      ? "shell, map, and teacher share oo-game-try-progress-v1 (doneIds, finished, checked). flyTo gets visited: doneIds. With the lock off, finishing a place opens the next one."
      : `progress does not match: ${missingParts.join(", ") || "NOT FOUND"}`,
  ));

  const server = await startServer(scratch.dir);
  let modelDeployed = "NOT RUN";
  let assetSummary = "NOT RUN";
  let assetSamples = [];
  let assetFull = [];
  try {
    const collected = collectLessonAssets(dataDir);
    if (collected.missingLessons.length) missing.push(`lesson JSON NOT FOUND: ${collected.missingLessons.join(", ")}`);
    const resolver = lessonResolver(path.join(scratch.dir, "oo-game-try/lessons/player.js"));
    const probed = await probeAssets(server.origin, scratch.dir, collected, resolver);
    assetFull = probed.failures;
    const onDisk = probed.failures.filter((item) => item.onDisk.length).length;
    const gone = probed.failures.length - onDisk;
    const via = resolver ? "oo-game-try/lessons/player.js assetUrl, from the lessons page" : "the old oo-lessons-try candidate order, because lessons/player.js was NOT FOUND";
    assetSummary = collected.assets.length
      ? `${probed.unique} unique picture and Harper URLs. Resolved by ${via}. ${probed.ok} returned 200. ${probed.failures.length} returned 404. ${onDisk} of those 404s exist somewhere else in the repo. ${gone} exist nowhere that this check looked. L20 was not edited.`
      : "No picture or Harper URLs were collected.";
    checks.push(check(
      "lesson-assets-from-lessons-folder",
      !resolver ? "NOT FOUND" : probed.failures.length ? "FAIL" : "PASS",
      !resolver
        ? "oo-game-try/lessons/player.js NOT FOUND, so the request URL could not be taken from the player"
        : probed.failures.length
          ? `${probed.failures.length} URLs 404. Example: ${probed.failures[0].example} stores \`${probed.failures[0].stored}\` and the player requests \`${probed.failures[0].request}\`.`
          : "every picture and Harper mp3 returned 200 from the URL lessons/player.js puts on the element",
    ));
    const pathBugs = probed.failures.filter((row) => row.onDisk.length);
    const missingFiles = probed.failures.filter((row) => !row.onDisk.length);
    assetSamples = pathBugs.slice(0, 15).concat(missingFiles.slice(0, 10));
    for (const item of missingFiles.slice(0, 15)) {
      missing.push(`${item.example} ${item.stored} → ${item.request} HTTP ${item.status} and NOT FOUND on disk`);
    }

    const mediaItems = listedMedia(scratch.dir);
    const reviewItems = REVIEW_FILMS.map((url) => ({ kind: "review", id: url.split("/").pop(), url }));
    const mapItems = MAP_MEDIA.map((url) => ({ kind: "map", id: url.split("/").pop(), url }));
    const mediaPromise = probeUrls(mediaItems.concat(reviewItems, mapItems));
    const deployedPromise = fetch("https://mrjkorea.github.io/oo-game-try/", { redirect: "follow" })
      .then(async (response) => ({ status: response.status, html: await response.text() }))
      .catch((error) => ({ status: 0, html: "", error: error.message }));

    const { chromium } = await import("playwright");
    const browser = await runBrowserChecks({
      origin: server.origin,
      clips: clips.clips || { films: {} },
      chromium,
      budgetMs: 540000,
    });
    checks.push(...browser.checks);
    const media = await mediaPromise;
    const reviewFails = media.failures.filter((item) => item.kind === "review");
    const mapFails = media.failures.filter((item) => item.kind === "map");
    const filmFails = media.failures.filter((item) => item.kind === "film");
    const voiceFails = media.failures.filter((item) => item.kind === "voice");
    checks.push(check(
      "review-films",
      reviewFails.length ? "FAIL" : "PASS",
      reviewFails.length
        ? reviewFails.map((item) => `${item.id} HTTP ${item.status || "NOT FOUND"}`).join(", ")
        : "zap-transfer.mp4, explode-pop.mp4, and rebuild.mp4 return 200",
    ));
    checks.push(check(
      "clips-and-voices-200",
      filmFails.length || voiceFails.length ? "FAIL" : "PASS",
      filmFails.length || voiceFails.length
        ? `${filmFails.length} film and ${voiceFails.length} voice URLs did not return 200. Example: ${(filmFails[0] || voiceFails[0]).url} HTTP ${(filmFails[0] || voiceFails[0]).status || "NOT FOUND"}`
        : `${mediaItems.filter((item) => item.kind === "film").length} film URLs and ${mediaItems.filter((item) => item.kind === "voice").length} voice URLs returned 200`,
    ));
    checks.push(check(
      "map-media-urls",
      mapFails.length ? "FAIL" : "PASS",
      mapFails.length
        ? mapFails.map((item) => `${item.url} HTTP ${item.status || "NOT FOUND"}`).join(", ")
        : "balloon-map.webp and world-map-loop.mp4 return 200",
    ));
    for (const item of media.failures.slice(0, 20)) {
      missing.push(`${item.kind} ${item.id} ${item.url} HTTP ${item.status || "NOT FOUND"}`);
    }
    const deployed = await deployedPromise;
    const deployedOk = deployed.status === 200 && /oo-game-try|Operation Override/i.test(deployed.html || "");
    checks.push(check(
      "deployed-site",
      deployedOk ? "PASS" : "FAIL",
      deployedOk
        ? "https://mrjkorea.github.io/oo-game-try/ returned 200"
        : `https://mrjkorea.github.io/oo-game-try/ HTTP ${deployed.status || "NOT FOUND"} ${deployed.error || ""}`.trim(),
    ));
    modelDeployed = deployedOk ? "https://mrjkorea.github.io/oo-game-try/ HTTP 200" : `HTTP ${deployed.status || "NOT FOUND"}`;
  } finally {
    await server.close();
  }

  const otherTests = [];
  const scripts = [
    ["locale", ["--test", "oo-game-try/content/locale/test/locale.test.mjs"]],
    ["lesson-data", ["oo-game-try/lessons/data-tests/rules.test.mjs"]],
    ["clips-check", ["oo-game-try/content/media/build-clips.mjs", "--check"]],
    ["voice-map", ["oo-game-try/content/script/voice-map.test.mjs"]],
    ["phonics", ["oo-game-try/lessons/sounds/check.mjs"]],
    ["lesson-embed", ["oo-game-try/lessons/test/embed.test.mjs"]],
    ["lesson-logic", ["oo-game-try/lessons/test/logic.test.mjs"]],
    ["lesson-teacher", ["oo-game-try/lessons/test/teacher.test.mjs"]],
    ["map-fly", ["--test", "oo-game-try/map/test/fly.test.mjs"]],
    ["teacher", ["oo-game-try/teacher/test/teacher.test.mjs"]],
    ["worksheet", ["oo-game-try/worksheet/test/worksheet.test.mjs"]],
  ];
  for (const [name, args] of scripts) {
    const script = args[args.length - 1].endsWith(".mjs") ? args[args.length - 1] : args[0];
    const file = args.find((arg) => arg.endsWith(".mjs"));
    if (!exists(scratch.dir, file)) {
      otherTests.push({ name, code: 127, out: `${file} NOT FOUND` });
      continue;
    }
    const result = await run("node", args, scratch.dir);
    otherTests.push({ name, code: result.code, out: result.out.slice(0, 4000) });
    checks.push(check(
      `owned-test-${name}`,
      result.code === 0 ? "PASS" : "FAIL",
      result.code === 0 ? `${file} passed` : result.out.split("\n").slice(0, 8).join(" | ") || `${file} failed`,
    ));
  }

  if (!selfTest.ok) {
    checks.unshift(check("harness-self-test", "FAIL", selfTest.failed.map((item) => `${item.id}: ${item.detail}`).join(" | ")));
  } else {
    checks.unshift(check("harness-self-test", "PASS", `${selfTest.checks.length} fixture checks passed in headless Chromium`));
  }

  impossible.push("Private engine repo mrjkorea/operation-override was not readable from this agent (GitHub returned no repository). PR2 en.csv was not compared byte for byte here. The voice branch README is the source for that blob id when the branch is merged into the scratch tree.");
  impossible.push("This run does not rewrite clips.json. build-clips.mjs was only used with --check.");
  if (!players.length) {
    impossible.push("The lessons player is not in the tree, so this run could not open play.html?id=L01&embed=1 and watch the browser request each picture.");
  }
  if (!exists(scratch.dir, "oo-game-try/index.html")) {
    impossible.push("The story shell is not in the tree, so the opening, balloon flight, teacher jump, and ending were not played. Those checks are NOT FOUND, not a guess about a page that was not there.");
  }

  const branch = (await run("git", ["rev-parse", "--abbrev-ref", "HEAD"], repo)).out.trim();
  const qaSha = (await run("git", ["rev-parse", "--short", "HEAD"], repo)).out.trim();
  const model = {
    when: new Date().toISOString(),
    branch,
    qaSha,
    base: scratch.base,
    head: scratch.head,
    merges: scratch.merges,
    liveMd5,
    deployed: modelDeployed,
    selfTest,
    checks,
    assetSummary,
    assetSamples,
    placeholders: "No placeholder pictures were marked in this run's asset table. L20 dog pair is the approved Oslo exception and was not edited. The QA fixture under qa/fixtures/ is the harness self-test, not game content.",
    missing,
    pending,
    impossible,
    otherTests,
  };
  fs.writeFileSync(reportPath, renderReport(model));
  fs.writeFileSync(detailPath, JSON.stringify({
    when: model.when,
    head: model.head,
    merges: model.merges,
    checks: checks.map(({ id, status, detail }) => ({ id, status, detail })),
    assetFailures: assetFull.slice(0, 40),
    missing,
    pending,
  }, null, 2));
  const failed = checks.filter((item) => item.status === "FAIL").length;
  const found = checks.filter((item) => item.status === "NOT FOUND").length;
  const waiting = checks.filter((item) => item.status === "PENDING").length;
  console.log(`report ${reportPath}`);
  console.log(`${checks.length} checks, ${failed} failed, ${waiting} pending, ${found} not found`);
  if (!selfTest.ok) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
