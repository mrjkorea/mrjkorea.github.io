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

check("script has 1223 lines", script.length === 1223);
check("voice map has 1223 entries", Object.keys(voiceMap).length === 1223);
check("ids are unique", idSet.size === ids.length);

for (const row of script) {
  const entry = voiceMap[row.line_id];
  check(`entry ${row.line_id}`, entry != null);
  if (!entry) continue;
  check(`url ${row.line_id}`, typeof entry.url === "string" && entry.url.endsWith(".mp3"));
  check(`voice role ${row.line_id}`, voices.has(entry.voice));
  check(`source ${row.line_id}`, ["rerecord-57", "fish-21", "old", "harper"].includes(entry.source));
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

const extras = Object.keys(voiceMap).filter((id) => !idSet.has(id));
check("no extra voice-map ids", extras.length === 0);

const pending = Object.entries(voiceMap).filter(([, entry]) => entry.pending_push);
check("98 pending-push paths", pending.length === 98);
for (const [id, entry] of pending) {
  check(`pending path ${id}`, entry.pending_push === `game-try/voice/openbot-98/${entry.pending_push.split("/").slice(-2).join("/")}`);
  check(`pending file name ${id}`, entry.pending_push.endsWith(`/${id}.mp3`));
}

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
  check(`balloon slot ${id}`, entry && entry.balloon_slot_status === "missing" && entry.balloon_slot.endsWith(`/${id}.mp3`));
}

const byId = new Map(script.map((row) => [row.line_id, row]));
check("film cue arrive stays 3000", byId.get("01-france.arrive.01").at_ms === "3000");
check("film cue won stays 2000", byId.get("01-france.won.02").at_ms === "2000");
check("balloon sentence kept", byId.get("opening.film.17").text === "Stay close to me. We have a long flight in the balloon ahead.");
check("typing word claw kept", byId.get("words.claw").text === "claw");
check("no door key wording", script.every((row) => !/door key|house key|skeleton key/i.test(row.text)));

const urls = Object.values(voiceMap).map((entry) => entry.url);
const nonHarper = Object.values(voiceMap).filter((entry) => entry.voice !== "harper").map((entry) => entry.url);
check("non-Harper playable urls are unique", new Set(nonHarper).size === nonHarper.length);

const words = script.filter((row) => row.flags === "WORD");
check("every picture word is Harper", words.every((row) => voiceMap[row.line_id].voice === "harper" && voiceMap[row.line_id].source === "harper"));
const sounds = script.filter((row) => row.flags === "SOUND");
check("sound prompts are not labeled Harper", sounds.every((row) => voiceMap[row.line_id].voice !== "harper"));
const readme = readFileSync(join(root, "voice/README.md"), "utf8");
const neededBlock = readme.split("## HARPER-NEEDED")[1] || "";
const neededRows = neededBlock.split("\n").filter((line) => line.startsWith("| `"));
check("HARPER-NEEDED count line", neededBlock.includes(`Count: ${neededRows.length}`));
check("every sound line is listed for Harper", sounds.every((row) => neededBlock.includes(`\`${row.line_id}\``)));
check("Harper dictation is the whole word", ["04-canada.dict.03", "07-india.dict.03", "10-athens.dict.03"].every((id) => voiceMap[id].voice === "harper"));
check("no Harper url on a hal3 line", Object.values(voiceMap).every((entry) => entry.voice !== "hal3" || !entry.url.includes("harper")));

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`ok ${script.length} lines, ${ai.length} ai, ${pending.length} pending-push, ${balloon.length} balloon slots`);
