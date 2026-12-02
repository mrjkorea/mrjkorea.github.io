import spotsJson from "../content/map-spots.json";

/** Letters the game draws on a blank keycap. Never a picture of a door key. */
export const KEYCAP_LABELS = [
  "F", "A", "T", "C", "J", "H", "I", "S", "K", "TH",
  "D", "N", "R", "E", "EE", "A", "I", "SH", "CH", "O",
  "O", "L", "P", "U", "G", "U", "M", "B", "W", "WH",
  "V", "QU", "Y", "Z", "OO", "OO", "AW", "OU", "NG", "X",
] as const;

export type Spot = [number, number];

export function lessonId(n: number): string {
  return `L${String(n).padStart(2, "0")}`;
}

export function reviewId(n: number): string {
  return `R${String(n).padStart(2, "0")}`;
}

/**
 * Opening, then L01..L40 with a review after every 4th lesson, then the ending.
 * There is no getting-started lesson and no separate countdown step.
 */
export function storyOrder(): string[] {
  const ids = ["opening"];
  for (let n = 1; n <= 40; n += 1) {
    ids.push(lessonId(n));
    if (n % 4 === 0) ids.push(reviewId(n / 4));
  }
  ids.push("ending");
  return ids;
}

export function keycapLabel(id: string): string {
  const n = Number(id.slice(1));
  if (!id.startsWith("L") || n < 1 || n > 40) return "";
  return KEYCAP_LABELS[n - 1] ?? "";
}

const spots = spotsJson as unknown as Record<string, Spot>;

export function mapSpots(): Record<string, Spot> {
  return spots;
}

export function spotFor(id: string): Spot {
  return spots[id] ?? [50, 50];
}

/** The final sentence from the engine. Shown as words. Not typed. No clock. */
export const FINAL_LINE = "sudo override shut down all rogue ai networks now";

export function finalLineDisplay(): string {
  return FINAL_LINE.toUpperCase();
}
