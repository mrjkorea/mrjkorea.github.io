import { filmUrl, listedStills, type ClipsFile } from "./clips";
import { asset, media } from "./media";
import { stillFromNote, type ScriptLine } from "./script";

export type MomentKind =
  | "opening"
  | "ending"
  | "arrival"
  | "greeting"
  | "friend-loop"
  | "history-film"
  | "key-won";

const ENDING_STILLS = [
  "ending/end-station.webp",
  "ending/end-sky-empty.webp",
  "ending/end-boom.webp",
  "ending/end-fall.webp",
  "ending/end-keyboards-on.webp",
];

/** Old arrival.webp and key-won.webp fail the new rules, so they are not used. */
export function fallbackStill(kind: MomentKind, folder: string, line: ScriptLine | undefined, index: number): string {
  if (kind === "opening") return asset("opening/opening-film.webp");
  if (kind === "ending") return media(ENDING_STILLS[index % ENDING_STILLS.length] ?? ENDING_STILLS[0]);
  if (kind === "arrival") return media(`stills/${folder}/arrival-start.webp`);
  if (kind === "key-won") return media(`stills/${folder}/key-won-start.webp`);
  if (kind === "greeting") return asset(`${folder}/greeting.webp`);
  if (kind === "friend-loop") return asset(`${folder}/friend.webp`);
  const fromNote = line ? stillFromNote(line.sceneNote) : null;
  if (fromNote) return asset(`${fromNote}.webp`);
  return asset(`${folder}/history-1.webp`);
}

export function momentStill(
  clips: ClipsFile | null,
  kind: MomentKind,
  folder: string,
  line: ScriptLine | undefined,
  index: number,
): string {
  const listed = listedStills(clips, folder, kind);
  if (listed.length > 0) return listed[index % listed.length] ?? listed[0];
  return fallbackStill(kind, folder, line, index);
}

export function momentFilm(clips: ClipsFile | null, kind: MomentKind, folder: string): string | null {
  return filmUrl(clips, folder, kind);
}
