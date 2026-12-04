#!/usr/bin/env node
/**
 * Sound-timeline check (3 Dec 2026). Run before publishing any film or voice line:
 *
 *   node scripts/sound-check.mjs [path/to/site-folder] [--out report-dir]
 *
 * The site folder is oo-game-try/ or operation-override/ (default: the folder this shell is in).
 * It reads content/script/en.csv, content/voice-map.json, content/clips.json and
 * game/shell/src/ending.ts, downloads each film and voice line once (cache: $OO_CHECK_CACHE or
 * /tmp/oo-sound-check), and plans every moment with the game's own timing (src/timeline.ts).
 * A moment FAILS when:
 *   - a voice runs more than 0.5 s past its picture and the picture does not hold,
 *   - a line is cut (the next line starts before it ends),
 *   - a required moment has no voice,
 *   - a voice mp3 is missing or quieter than -50 dB (mean volume),
 *   - a start time (at_ms) falls past the end of the film.
 * Writes sound-check.json, sound-check.md and timeline.json (the oo-films index plays timeline.json).
 * Exit code 1 if anything fails. Needs ffmpeg/ffprobe, curl and Node 22.6+ (TypeScript stripping).
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { planTimeline, holdPointMs, placeSegments, REVIEW_VOICE } from "../src/timeline.ts";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const outIdx = args.indexOf("--out");
const outDir = outIdx >= 0 ? resolve(args[outIdx + 1]) : null;
const positional = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--out");
const site = resolve(positional[0] ?? join(here, "../../.."));
const cache = process.env.OO_CHECK_CACHE || "/tmp/oo-sound-check";
mkdirSync(cache, { recursive: true });
const PAGES = "https://mrjkorea.github.io/";
const HOLD_LIMIT_MS = 500;
const QUIET_DB = -50;

function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i += 1; } else quoted = false; } else cell += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (ch !== "\r") cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows[0];
  return rows.slice(1).filter((r) => r.some((v) => v)).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

const script = parseCsv(readFileSync(join(site, "content/script/en.csv"), "utf8")).map((r) => ({
  lineId: r.line_id, section: r.section, playOrder: Number(r.play_order), speaker: r.speaker, text: r.text,
  audioFile: r.audio_file, flags: r.flags, atMs: r.at_ms && r.at_ms.trim() ? Number(r.at_ms) : null,
}));
const voiceMap = JSON.parse(readFileSync(join(site, "content/voice-map.json"), "utf8"));
const clips = JSON.parse(readFileSync(join(site, "content/clips.json"), "utf8"));
const endingSrc = readFileSync(join(site, "game/shell/src/ending.ts"), "utf8");

function absolute(url) {
  if (!url) return "";
  if (/^https?:/.test(url)) return url;
  if (url.startsWith("../operation-override-media/")) return PAGES + "operation-override-media/" + url.slice("../operation-override-media/".length);
  if (url.startsWith("../operation-override/")) return PAGES + "operation-override/" + url.slice("../operation-override/".length);
  return PAGES + url.replace(/^(\.\.\/)+/, "");
}
function voiceUrl(line) {
  if (/^ending\.film\.\d+$/.test(line.lineId)) return PAGES + `operation-override-media/game-try/ending-v2/voice/${line.lineId}.mp3`;
  const listed = voiceMap[line.lineId]?.url;
  if (listed) return absolute(listed);
  return line.audioFile ? PAGES + "operation-override/assets/" + line.audioFile : "";
}
function fetchCached(url) {
  const file = join(cache, createHash("md5").update(url).digest("hex") + (url.match(/\.\w+$/)?.[0] ?? ""));
  if (!existsSync(file)) {
    try {
      execFileSync("curl", ["-sSfL", "--retry", "2", "--connect-timeout", "15", "--max-time", "90", "-o", file + ".part", url], { stdio: ["ignore", "ignore", "pipe"] });
      renameSync(file + ".part", file);
    } catch {
      return null;
    }
  }
  return file;
}
const probed = new Map();
function measure(url, wantLoud) {
  const key = url + (wantLoud ? "#loud" : "");
  if (probed.has(key)) return probed.get(key);
  const result = { ok: false, ms: 0, meanDb: null };
  const file = url ? fetchCached(url) : null;
  if (file) {
    try {
      const d = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
      result.ms = Math.round(Number(d.trim()) * 1000);
      result.ok = result.ms > 0;
      if (wantLoud) {
        const r = execFileSync("sh", ["-c", 'ffmpeg -hide_banner -nostats -i "$1" -af volumedetect -f null - 2>&1', "sh", file], { encoding: "utf8" });
        const m = r.match(/mean_volume: (-?[\d.]+) dB/);
        result.meanDb = m ? Number(m[1]) : -91;
      }
    } catch {
      result.ok = false;
    }
  }
  probed.set(key, result);
  return result;
}
function filmOf(folder, kind) {
  const slot = clips.films?.[`${folder}/${kind}`];
  return slot && typeof slot.url === "string" && slot.url ? absolute(slot.url) : null;
}

const moments = [];
function addMoment({ id, label, part, filmUrl, loop, lines, required = true }) {
  const problems = [];
  const cues = lines.map((line) => {
    const url = voiceUrl(line);
    const m = measure(url, true);
    if (!m.ok) problems.push(`${line.lineId}: voice file missing (${url || "no url"})`);
    else if (m.meanDb != null && m.meanDb < QUIET_DB) problems.push(`${line.lineId}: voice too quiet (${m.meanDb} dB)`);
    return { id: line.lineId, atMs: line.atMs, durMs: m.ms, url, text: line.text, speaker: line.speaker, meanDb: m.meanDb };
  });
  if (required && cues.length === 0) problems.push("required moment has no voice");
  let filmMs = null;
  if (filmUrl) {
    const f = measure(filmUrl, false);
    if (!f.ok) problems.push(`film missing (${filmUrl})`);
    else filmMs = f.ms;
  }
  const plan = planTimeline(cues, filmMs, loop);
  problems.push(...plan.problems);
  plan.cues.forEach((c, i) => {
    const next = plan.cues[i + 1];
    if (next && next.startMs < c.endMs) problems.push(`${c.id}: cut by ${next.id} (${c.endMs - next.startMs} ms)`);
  });
  if (filmMs && !loop) {
    plan.cues.forEach((c, i) => {
      const pictureEnd = holdPointMs(cues, i, filmMs);
      const shotEnd = pictureEnd != null ? pictureEnd : filmMs;
      const held = plan.holds
        .filter((h) => h.startMs < c.endMs && h.startMs + h.ms > c.startMs)
        .reduce((sum, h) => sum + Math.min(c.endMs, h.startMs + h.ms) - Math.max(c.startMs, h.startMs), 0);
      const filmAtEnd = Math.min(filmMs, c.filmAtMs + (c.endMs - c.startMs) - held);
      const past = filmAtEnd - shotEnd;
      if (past > HOLD_LIMIT_MS) problems.push(`${c.id}: voice runs ${past} ms past its picture with no hold`); // 0.5 s past the hold point, no extra lead
    });
  }
  moments.push({
    id, label, part, filmUrl, filmMs, loop: !!loop, totalMs: plan.totalMs,
    cues: cues.map((c, i) => ({ ...c, ...plan.cues[i] })), holds: plan.holds, problems, ok: problems.length === 0,
  });
  return moments[moments.length - 1];
}

addMoment({ id: "opening", label: "Opening", part: "opening", filmUrl: filmOf("opening", "opening"), loop: false, lines: script.filter((l) => l.section === "opening" && l.flags !== "PHONE-ONLY") });

const folders = [...new Set(script.filter((l) => /^\d\d-/.test(l.section)).map((l) => l.section))].sort();
const PART_LABEL = {
  arrival: "Arrival", history: "History", greeting: "Greeting (the drone steals the key)",
  "friend-loop": "Friend talks (film repeats)", "key-won": "Key won", "friend-bye": "Friend says goodbye (film repeats)",
};
const REVIEW_MEDIA = PAGES + "operation-override-media/game-try/lessons/review/";
const beatLine = (b, at) => ({ lineId: REVIEW_VOICE[b], section: "review", playOrder: 0, speaker: /zap|explode|rebuild/.test(b) ? "ai" : "boy", text: voiceMap[REVIEW_VOICE[b]]?.text ?? "", audioFile: "", flags: "", atMs: at });
for (const folder of folders) {
  for (const seg of placeSegments(script, folder)) {
    addMoment({ id: `${folder}/${seg.part}`, label: `${folder} · ${PART_LABEL[seg.part]}`, part: seg.part, filmUrl: filmOf(folder, seg.film), loop: seg.loop, lines: seg.lines });
  }
  const n = Number(folder.slice(0, 2));
  if (n % 4 === 0) {
    const r = n / 4;
    const sec = `review-${String(r).padStart(2, "0")}`;
    const mine = script.filter((l) => l.section === sec && l.flags !== "PHONE-ONLY");
    addMoment({ id: `${sec}/intro`, label: `Review ${r} · before the test (stills)`, part: "review-intro", filmUrl: null, loop: false, lines: mine.filter((l) => !l.lineId.includes(".dict.") && !l.lineId.includes(".pass.")) });
    addMoment({ id: `${sec}/zap`, label: `Review ${r} · the boy zaps into the drone`, part: "review-beat", filmUrl: REVIEW_MEDIA + "zap-transfer.mp4", loop: false, lines: [beatLine("zap", 200), beatLine("transfer", 3000)] });
    addMoment({ id: `${sec}/inside`, label: `Review ${r} · inside the drone (still)`, part: "review-beat", filmUrl: null, loop: false, lines: [beatLine("inside", null)] });
    addMoment({ id: `${sec}/explode`, label: `Review ${r} · the boy wins and the drone explodes`, part: "review-beat", filmUrl: REVIEW_MEDIA + "explode-pop.mp4", loop: false, lines: [beatLine("explode", 200), beatLine("pop", 3000)] });
    addMoment({ id: `${sec}/rebuild`, label: `Review ${r} · the drone rebuilds itself`, part: "review-beat", filmUrl: REVIEW_MEDIA + "rebuild.mp4", loop: false, lines: [beatLine("rebuild", 200)] });
    addMoment({ id: `${sec}/pass`, label: `Review ${r} · test passed (stills)`, part: "review-pass", filmUrl: null, loop: false, lines: mine.filter((l) => l.lineId.includes(".pass.")) });
  }
}

const pauseMs = Number(endingSrc.match(/TYPING_PAUSE_MS = (\d+)/)[1]);
const endCues = [...endingSrc.matchAll(/lineId: "(ending\.film\.\d+)", speaker: "(\w+)",[^}]*?text: "([^"]*)", atMs: (\d+)/g)].map((m) => ({
  lineId: m[1], speaker: m[2], text: m[3], atMs: Number(m[4]), section: "ending", playOrder: 0, audioFile: "", flags: "",
}));
const endingFilm = PAGES + "operation-override-media/game-try/ending-v2/ending-film.mp4";
const part1 = addMoment({ id: "ending/part-1", label: "Ending part 1 (stops for the master key at 41.458 s)", part: "ending", filmUrl: endingFilm, loop: false, lines: endCues.filter((c) => c.atMs < pauseMs) });
const part2 = addMoment({ id: "ending/part-2", label: "Ending part 2 (plays only after the master key is typed)", part: "ending", filmUrl: endingFilm, loop: false, lines: endCues.filter((c) => c.atMs >= pauseMs) });
for (const c of part1.cues) if (c.atMs + c.durMs > pauseMs + HOLD_LIMIT_MS) part1.problems.push(`${c.id}: runs past the typing pause`);
for (const m of [part1, part2]) {
  m.cues.forEach((c, i) => {
    const next = m.cues[i + 1];
    if (next && c.atMs + c.durMs > next.atMs) m.problems.push(`${c.id}: overlaps ${next.id} on the ending clock`);
  });
  m.ok = m.problems.length === 0;
}
part1.endingPauseMs = pauseMs;
part2.endingResumeMs = pauseMs;
part2.totalMs = Math.max(0, part2.totalMs - pauseMs);

// Friend-voice rule: every friend uses exactly ONE voice id in every scene (content/friend-voices.json).
const friendProblems = [];
{
  const fvPath = join(site, "content/friend-voices.json");
  if (!existsSync(fvPath)) friendProblems.push("content/friend-voices.json is missing");
  else {
    const fv = JSON.parse(readFileSync(fvPath, "utf8"));
    const vmap = JSON.parse(readFileSync(join(site, "content/voice-map.json"), "utf8"));
    const seenIds = new Map();
    for (const [name, f] of Object.entries(fv.friends)) {
      const ids = new Set(Object.values(f.lines));
      if (ids.size !== 1 || !ids.has(f.voice_id)) friendProblems.push(`${name} has ${ids.size} voices: ${[...ids].join(", ")}`);
      if (f.voice_id === "a79698cbbba6435d86ee335fbd999c41") friendProblems.push(`${name} uses the forbidden owner voice`);
      if (seenIds.has(f.voice_id)) friendProblems.push(`${name} and ${seenIds.get(f.voice_id)} share one voice id`);
      seenIds.set(f.voice_id, name);
      for (const lid of Object.keys(f.lines)) if (!vmap[lid]) friendProblems.push(`${name}: ${lid} has no voice-map entry`);
    }
    if (Object.keys(fv.friends).length !== 40) friendProblems.push(`expected 40 friends, found ${Object.keys(fv.friends).length}`);
  }
}
// Spoken audio is English only. A chosen native language is written text, never a voice.
const englishAudioProblems = [];
{
  const vmap = JSON.parse(readFileSync(join(site, "content/voice-map.json"), "utf8"));
  const langish = /voice\/v3\/father\/|voice\/v3\/review\/(?!review\.)/;
  for (const [id, e] of Object.entries(vmap)) {
    const url = (e && e.url) || "";
    if (langish.test(url)) englishAudioProblems.push(`${id} voice-map url is not English: ${url}`);
  }
  for (const name of ["father-voice.json", "review-voice.json"]) {
    if (existsSync(join(site, "lessons", name))) englishAudioProblems.push(`lessons/${name} must be removed (non-English voices)`);
  }
  const player = readFileSync(join(site, "lessons/player.js"), "utf8");
  if (player.includes("v3/father/") || player.includes("father-voice.json") || player.includes("review-voice.json") || /v3\/review\/" \+/.test(player)) {
    englishAudioProblems.push("lessons/player.js still picks a non-English voice");
  }
}
const failed = moments.filter((m) => !m.ok);
const summary = {
  friendVoices: friendProblems.length ? "FAIL" : "ok (40 friends, one voice id each)",
  englishAudio: englishAudioProblems.length ? "FAIL" : "ok (English voices only)",
  checkedAt: new Date().toISOString(), site: site.split("/").slice(-1)[0], moments: moments.length,
  passed: moments.length - failed.length, failed: failed.length, voiceLines: moments.reduce((s, m) => s + m.cues.length, 0),
};
const dest = outDir ?? join(site, "content");
mkdirSync(dest, { recursive: true });
writeFileSync(join(dest, "sound-check.json"), JSON.stringify({ summary, moments }, null, 1) + "\n");
const timeline = {
  note: "Made by game/shell/scripts/sound-check.mjs with the game's own timing (src/timeline.ts). A hold = the film pauses on that frame until the voice ends.",
  checkedAt: summary.checkedAt,
  endingPauseMs: pauseMs,
  moments: moments.map((m) => ({
    id: m.id, label: m.label, film: m.filmUrl, filmMs: m.filmMs, loop: m.loop, totalMs: m.totalMs, ok: m.ok,
    endingPauseMs: m.endingPauseMs, endingResumeMs: m.endingResumeMs,
    cues: m.cues.map((c) => ({ id: c.id, url: c.url, text: c.text, speaker: c.speaker, atMs: c.atMs, filmAtMs: c.filmAtMs, startMs: c.startMs, endMs: c.endMs })),
    holds: m.holds,
  })),
};
writeFileSync(join(dest, "timeline.json"), JSON.stringify(timeline) + "\n");
const fmt = (ms) => (ms / 1000).toFixed(1) + " s";
let md = `# Sound-timeline check\n\nChecked ${summary.checkedAt} (UTC) on \`${summary.site}\`.\n\n**${summary.passed} of ${summary.moments} moments pass, ${summary.failed} fail.** ${summary.voiceLines} voice lines checked. Friend voices: ${summary.friendVoices}. English audio: ${summary.englishAudio}.\n\nRules: a voice may not run more than 0.5 s past its picture unless the picture holds (the picture ends at the next line's hold point, with no extra lead time); no line may be cut; every required moment has a voice; every mp3 is louder than -50 dB; no start time falls past the end of its film.\n\n| Moment | Film | Plays for | Lines | Holds | Result |\n|---|---|---|---|---|---|\n`;
for (const m of moments) {
  md += `| ${m.label} | ${m.filmMs ? fmt(m.filmMs) + (m.loop ? " (repeats)" : "") : "stills"} | ${fmt(m.totalMs)} | ${m.cues.length} | ${m.holds.length ? m.holds.map((h) => fmt(h.ms)).join(", ") : "-"} | ${m.ok ? "pass" : "FAIL: " + m.problems.join("; ")} |\n`;
}
writeFileSync(join(dest, "sound-check.md"), md);
console.log(`${summary.passed}/${summary.moments} moments pass, ${summary.failed} fail, ${summary.voiceLines} voice lines.`);
for (const m of failed) console.log(`FAIL ${m.id}: ${m.problems.join("; ")}`);
console.log(`friend voices: ${summary.friendVoices}`);
for (const p of friendProblems) console.log(`FAIL friend voice: ${p}`);
console.log(`english audio: ${summary.englishAudio}`);
for (const p of englishAudioProblems) console.log(`FAIL english audio: ${p}`);
process.exit(failed.length || friendProblems.length || englishAudioProblems.length ? 1 : 0);
