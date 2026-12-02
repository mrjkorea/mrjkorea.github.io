/** Original chiptune patterns. Not taken from any game. Degrees are semitone offsets. */

export type Region =
  | "europe"
  | "north"
  | "mediterranean"
  | "east"
  | "southeast"
  | "south"
  | "middle"
  | "africa"
  | "americas"
  | "islands"
  | "andes"
  | "oceania";

export type TuneId = "title" | "map" | "lesson" | "ending" | Region;

export type Tune = {
  root: number;
  /** Seconds for one step. Kept slow so the tune stays under the voice. */
  step: number;
  lead: Array<number | null>;
  bass: number[];
};

const REGION_BY_LESSON: Region[] = [
  "europe",
  "europe",
  "east",
  "americas",
  "east",
  "islands",
  "south",
  "southeast",
  "east",
  "mediterranean",
  "middle",
  "africa",
  "americas",
  "europe",
  "islands",
  "andes",
  "north",
  "east",
  "andes",
  "north",
  "mediterranean",
  "mediterranean",
  "europe",
  "europe",
  "africa",
  "islands",
  "americas",
  "europe",
  "oceania",
  "europe",
  "southeast",
  "oceania",
  "middle",
  "europe",
  "oceania",
  "europe",
  "southeast",
  "africa",
  "southeast",
  "americas",
];

export function regionForLesson(lessonNumber: number): Region {
  return REGION_BY_LESSON[lessonNumber - 1] ?? "europe";
}

export const TUNES: Record<TuneId, Tune> = {
  title: tune(392, 0.42, [0, 4, 7, 4, 9, 7, 4, 0], [0, -5]),
  map: tune(349.23, 0.46, [0, 2, 4, 7, 4, 2, 0, 4], [0, -3]),
  lesson: tune(329.63, 0.4, [0, 4, 5, 4, 2, 0, 4, 7], [0, -5]),
  ending: tune(440, 0.44, [0, 4, 7, 12, 7, 4, 5, 0], [0, 5]),
  europe: tune(392, 0.36, [0, 4, 7, 4, 5, 4, 2, 0, 2, 4, 7, 4, 0, 2, 4, 0], [0, -5, 5, -5]),
  north: tune(349.23, 0.4, [0, 3, 7, 3, 5, 3, 0, -2, 0, 3, 7, 10, 7, 3, 0, 3], [0, -4]),
  mediterranean: tune(415.3, 0.34, [0, 2, 4, 7, 10, 7, 4, 2, 0, 4, 7, 4, 2, 0, -2, 0], [0, -5, 4, -5]),
  east: tune(493.88, 0.42, [0, 4, 7, 4, 0, null, 7, 12, 7, 4, 0, 4, 7, 11, 7, 0], [0, -5]),
  southeast: tune(440, 0.38, [0, 2, 4, 7, 4, 2, 7, 4, 0, 4, 7, 9, 7, 4, 2, 0], [0, -7, 5, -7]),
  south: tune(369.99, 0.4, [0, 2, 5, 7, 5, 2, 0, 5, 7, 12, 7, 5, 2, 0, 5, 0], [0, -5, 7, -5]),
  middle: tune(311.13, 0.38, [0, 1, 4, 7, 8, 7, 4, 1, 0, 4, 7, 8, 7, 4, 1, 0], [0, -5]),
  africa: tune(349.23, 0.32, [0, 0, 4, 7, 4, 7, 9, 7, 4, 0, 4, 7, 4, 2, 0, 4], [0, 5, -5, 5]),
  americas: tune(392, 0.34, [0, 4, 7, 9, 7, 4, 5, 4, 2, 0, 4, 7, 4, 2, 4, 0], [0, -5, 5, 0]),
  islands: tune(440, 0.33, [0, 4, 7, 4, 9, 7, 4, 0, 4, 7, 12, 9, 7, 4, 2, 0], [0, 4, -5, 4]),
  andes: tune(329.63, 0.4, [0, 3, 7, 10, 7, 3, 0, 3, 7, 3, 0, -2, 0, 3, 7, 0], [0, -5]),
  oceania: tune(466.16, 0.4, [0, 4, 7, 12, 7, 4, 9, 7, 4, 0, 4, 7, 4, 2, 0, 4], [0, -7, 5, -7]),
};

function tune(root: number, step: number, lead: Array<number | null>, bass: number[]): Tune {
  return { root, step, lead, bass };
}

/** `01-france/background` becomes `stages/L01-france`. Other scenes have no stage loop. */
export function stageAssetPath(scenePath: string): string | null {
  const folder = scenePath.split("/")[0] ?? "";
  const match = /^(\d{2})-(.+)$/.exec(folder);
  if (!match) return null;
  return `stages/L${match[1]}-${match[2]}`;
}

/** A later loop video is `stages/L01-france-loop`. The still keeps the name without `-loop`. */
export function stageLoopPath(scenePath: string): string | null {
  const still = stageAssetPath(scenePath);
  return still ? `${still}-loop` : null;
}

/** A clip with no real length is silence. Do not play it. */
export function clipIsAudible(duration: number): boolean {
  return Number.isFinite(duration) && duration >= 0.05;
}
