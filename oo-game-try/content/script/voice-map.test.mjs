/**
 * Voice map checks for oo-game-try.
 * Run from the repo root: node oo-game-try/content/script/voice-map.test.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const csvText = readFileSync(join(root, "script/en.csv"), "utf8");
const voiceMap = JSON.parse(readFileSync(join(root, "voice-map.json"), "utf8"));

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += ch;
      }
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
  const header = rows[0] ?? [];
  return rows.slice(1).filter((cells) => cells.some((value) => value.length > 0)).map((cells) => {
    const record = {};
    header.forEach((name, index) => {
      record[name] = cells[index] ?? "";
    });
    return record;
  });
}

const failures = [];
function check(name, ok) {
  if (!ok) failures.push(name);
}

const script = parseCsv(csvText);
const ids = script.map((row) => row.line_id);
const idSet = new Set(ids);
const voices = new Set(["hal3", "harper", "dad", "boy", "friend"]);

check("script has 1303 lines (80 landing lines added 3 Dec 2026)", script.length === 1303);
check("voice map has 1337 entries", Object.keys(voiceMap).length === 1337);
check("ids are unique", idSet.size === ids.length);

for (const row of script) {
  const entry = voiceMap[row.line_id];
  check(`entry ${row.line_id}`, entry != null);
  if (!entry) continue;
  check(`url ${row.line_id}`, typeof entry.url === "string" && entry.url.endsWith(".mp3"));
  check(`voice role ${row.line_id}`, voices.has(entry.voice));
  check(`source ${row.line_id}`, ["rerecord-57", "fish-21", "old", "harper", "hal3", "balloon", "fish-1203", "old-trimmed-1203"].includes(entry.source));
  check(`duration ${row.line_id}`, Number.isInteger(entry.duration_ms) && entry.duration_ms > 0);
  if (row.speaker === "ai") {
    check(`ai voice is hal3 ${row.line_id}`, entry.voice === "hal3");
    check(`ai voice is not dad ${row.line_id}`, entry.voice !== "dad" && entry.voice !== "harper");
    check(`ai url is not harper ${row.line_id}`, !/harper/i.test(entry.url));
    check(`ai url is not a dad folder ${row.line_id}`, !/\/dad\//.test(entry.url));
    if (entry.source === "old") {
      check(`old ai needs hal3 ${row.line_id}`, entry.needs_hal3 === true && entry.old === true);
    } else {
      check(`new ai is not marked hal2 ${row.line_id}`, entry.needs_hal3 !== true);
    }
  }
}

const lessonIds = [];
for (const kind of ["tease", "upset"]) {
  for (let n = 1; n <= 10; n += 1) {
    const id = `lesson.${kind}.${String(n).padStart(2, "0")}`;
    lessonIds.push(id);
    const entry = voiceMap[id];
    check(`lesson entry ${id}`, entry && entry.voice === "hal3" && entry.source === "hal3");
    check(`lesson url ${id}`, entry && entry.url === `../operation-override-media/game-try/voice/hal3/lesson/${kind}-${String(n).padStart(2, "0")}.mp3`);
    check(`lesson is not Harper ${id}`, entry && !entry.url.includes("harper") && entry.voice !== "harper");
  }
}
const shared = (id) => /^land\.boy\.0[1-8]$/.test(id) || /^review\.(zap|transfer|inside|explode|pop|rebuild)\.01$/.test(id);
const extras = Object.keys(voiceMap).filter((id) => !idSet.has(id) && !lessonIds.includes(id) && !shared(id));
check("no extra voice-map ids", extras.length === 0);

const pending = Object.entries(voiceMap).filter(([, entry]) => entry.pending_push);
check("no pending-push paths", pending.length === 0);

const ai = script.filter((row) => row.speaker === "ai");
check("149 ai lines", ai.length === 149);

const balloon = [
  "opening.film.17",
  "01-france.arrive.03",
  "03-taiwan.arrive.01",
  "18-shanghai.won.04",
  "20-oslo.arrive.02",
  "35-cook-islands.won.04",
];
for (const id of balloon) {
  const entry = voiceMap[id];
  check(`balloon file ${id}`, entry && entry.source === "balloon" && entry.url.endsWith(`/balloon/${entry.balloon_slot.split("/").slice(-2).join("/")}`));
  check(`balloon voice ${id}`, entry && entry.voice !== "harper" && !entry.url.includes("harper"));
  check(`balloon slot ready ${id}`, entry && entry.balloon_slot_status === "ready" && entry.balloon_slot.endsWith(`/${id}.mp3`));
}

const byId = new Map(script.map((row) => [row.line_id, row]));
check("no wrong-key line restarts the word", script.filter((row) => /\.wrong\.0/.test(row.line_id)).every((row) => !/start (the word|over|again)|back to the start|from the beginning|restart/i.test(row.text)));
check("every place has a landing pair", script.filter((row) => /\.land\.0[12]$/.test(row.line_id)).length === 80);
check("review beats have voices", ["zap", "transfer", "inside", "explode", "pop", "rebuild"].every((beat) => voiceMap[`review.${beat}.01`]?.url?.endsWith(".mp3")));
check("film cue arrive is 2000 (voice-first, the film holds)", byId.get("01-france.arrive.01").at_ms === "2000");
check("film cue won stays 2000", byId.get("01-france.won.02").at_ms === "2000");
check("balloon sentence kept", byId.get("opening.film.17").text === "Stay close to me. We have a long flight in the balloon ahead.");
check("typing word claw kept", byId.get("words.claw").text === "claw");
check("no door key wording", script.every((row) => !/door key|house key|skeleton key/i.test(row.text)));

const urls = Object.values(voiceMap).map((entry) => entry.url);
const nonHarper = Object.entries(voiceMap).filter(([id, entry]) => entry.voice !== "harper" && !/\.land\.01$/.test(id)).map(([, entry]) => entry.url);
check("non-Harper playable urls are unique", new Set(nonHarper).size === nonHarper.length);

const words = script.filter((row) => row.flags === "WORD");
check("every picture word is Harper", words.every((row) => voiceMap[row.line_id].voice === "harper" && voiceMap[row.line_id].source === "harper"));
const sounds = script.filter((row) => row.flags === "SOUND");
check("sound prompts play Harper", sounds.every((row) => {
  const entry = voiceMap[row.line_id];
  return entry.voice === "harper" && entry.url.includes("/voice/harper/") && !entry.url.includes("/hal3/");
}));
const readme = readFileSync(join(root, "voice/README.md"), "utf8");
const neededBlock = readme.split("## HARPER-NEEDED")[1] || "";
const neededRows = neededBlock.split("\n").filter((line) => line.startsWith("| `"));
check("HARPER-NEEDED count line", neededBlock.includes("Count: 0") && neededRows.length === 0);
check("sixteen picture words use the new Harper word files", ["basket", "canoe", "drake", "drone", "jump-rope", "macaw", "maracas", "music-notes", "piano", "rain", "reed", "volcano", "whistle", "worm", "yo-yo", "zucchini"].every((word) => voiceMap[`words.${word}`].url.endsWith(`/voice/harper/words/${word}.mp3`)));
check("Harper dictation is the whole word", ["04-canada.dict.03", "07-india.dict.03", "10-athens.dict.03"].every((id) => voiceMap[id].voice === "harper"));
check("no Harper url on a hal3 line", Object.values(voiceMap).every((entry) => entry.voice !== "hal3" || !entry.url.includes("harper")));
check("ending film lines use ending-v2", script.filter((row) => row.line_id.startsWith("ending.film.")).every((row) => {
  const entry = voiceMap[row.line_id];
  return entry.url === `../operation-override-media/game-try/ending-v2/voice/${row.line_id}.mp3`
    && entry.source === "fish-21"
    && entry.needs_hal3 !== true;
}));
check("no ending line uses Harper or the new HAL 3 folder", script.filter((row) => row.line_id.startsWith("ending.film.")).every((row) => {
  const url = voiceMap[row.line_id].url;
  return !url.includes("/voice/harper/") && !url.includes("/voice/hal3/") && !url.includes("/voice/balloon/");
}));

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`ok ${script.length} lines, ${ai.length} ai, ${pending.length} pending-push, ${balloon.length} balloon slots`);
