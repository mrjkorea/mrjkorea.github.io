import { parseCsv } from "./csv";
import bundled from "../content/script/en.csv?raw";

export type ScriptLine = {
  playOrder: number;
  section: string;
  lineId: string;
  speaker: string;
  text: string;
  audioFile: string;
  sceneFile: string;
  sceneNote: string;
  atMs: number | null;
  flags: string;
};

function parseAtMs(value: string | undefined): number | null {
  if (!value || !value.trim()) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

export function parseScript(text: string): ScriptLine[] {
  return parseCsv(text).map((row) => ({
    playOrder: Number(row.play_order),
    section: row.section,
    lineId: row.line_id,
    speaker: row.speaker,
    text: row.text,
    audioFile: row.audio_file,
    sceneFile: row.scene_file,
    sceneNote: row.scene_note,
    atMs: parseAtMs(row.at_ms),
    flags: row.flags,
  }));
}

/** Engine PR2 script. Runtime content/script/en.csv replaces this when it is present. */
export function loadBundledScript(): ScriptLine[] {
  return parseScript(bundled);
}

export function linesIn(lines: ScriptLine[], section: string, kind?: string): ScriptLine[] {
  return lines
    .filter((line) => line.section === section && (!kind || line.lineId.split(".")[1] === kind))
    .filter((line) => line.flags !== "PHONE-ONLY" && line.flags !== "DROPPED");
}

/**
 * The greeting film carries the steal: the friend arrives with the key (greet.01), the drone
 * snatches it (arrive.01, arrive.02), and Dad answers (arrive.03). Starts come from at_ms and
 * the film holds until each voice ends (see timeline.ts). greet.02 now plays on the friend loop.
 */
export function greetingLines(lines: ScriptLine[], section: string): ScriptLine[] {
  return [...linesIn(lines, section, "greet").filter((line) => line.lineId.endsWith(".01")), ...linesIn(lines, section, "arrive")].sort(
    (a, b) => a.playOrder - b.playOrder,
  );
}

export function stillFromNote(note: string): string | null {
  const match = note.match(/([0-9]{2}-[a-z0-9-]+\/history-\d)/i);
  return match ? match[1] : null;
}

/** Lines 01–07 play before the master-key typing pause. Lines 08–13 play as the station falls. */
export function endingParts(lines: ScriptLine[]): { before: ScriptLine[]; after: ScriptLine[] } {
  const film = linesIn(lines, "ending").filter((line) => line.lineId.startsWith("ending.film."));
  const nOf = (line: ScriptLine) => Number(line.lineId.split(".").pop());
  return {
    before: film.filter((line) => {
      const n = nOf(line);
      return n >= 1 && n <= 7;
    }),
    after: film.filter((line) => nOf(line) >= 8),
  };
}

export function reviewSection(id: string): string {
  return `review-${id.slice(1)}`;
}

export function reviewCinema(lines: ScriptLine[], id: string): ScriptLine[] {
  return linesIn(lines, reviewSection(id)).filter(
    (line) => !line.lineId.includes(".dict.") && !line.lineId.includes(".pass."),
  );
}

export function reviewPass(lines: ScriptLine[], id: string): ScriptLine[] {
  return linesIn(lines, reviewSection(id)).filter((line) => line.lineId.includes(".pass."));
}
