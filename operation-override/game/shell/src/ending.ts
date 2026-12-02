import { media } from "./media";

/**
 * ending-v2, operation-override-media commit 62130f8.
 * The film is silent. Each voice starts at atMs from the film start.
 * There is no countdown.
 */
export const ENDING_FILM_URL = media("ending-v2/ending-film.mp4");
export const TYPING_PAUSE_MS = 41458;
export const ENDING_FILM_MS = 70917;
export const MASTER_LINE = "SUDO OVERRIDE SHUT DOWN ALL ROGUE AI NETWORKS NOW";

/** One frame before shot s6, so the station has not started to fall. */
export function typingHoldMs(pauseMs = TYPING_PAUSE_MS): number {
  return Math.max(0, pauseMs - 1000 / 24);
}

export type EndingCue = {
  lineId: string;
  speaker: "dad" | "ai" | "boy";
  voice: "dad" | "hal3" | "boy";
  text: string;
  atMs: number;
  durMs: number;
};

export const ENDING_CUES: readonly EndingCue[] = [
  { lineId: "ending.film.01", speaker: "dad", voice: "dad", text: "Forty friends, forty keys. Our super keyboard is back together!", atMs: 350, durMs: 6191 },
  { lineId: "ending.film.02", speaker: "ai", voice: "hal3", text: "Clever. But you can't reach me up here, in my station.", atMs: 7467, durMs: 4232 },
  { lineId: "ending.film.03", speaker: "ai", voice: "hal3", text: "My station is full of computers. Here, I am stronger than ever.", atMs: 13508, durMs: 4441 },
  { lineId: "ending.film.04", speaker: "dad", voice: "dad", text: "Now type the master key, the last line, on our super keyboard. Go slowly. Every letter, just right.", atMs: 19550, durMs: 8620 },
  { lineId: "ending.film.05", speaker: "boy", voice: "boy", text: "Dad, I can do this.", atMs: 28520, durMs: 2011 },
  { lineId: "ending.film.06", speaker: "ai", voice: "hal3", text: "Type all you like, little typist. One wrong letter, and I win.", atMs: 31467, durMs: 4624 },
  { lineId: "ending.film.07", speaker: "dad", voice: "dad", text: "Don't listen to it. Look at each letter. Slow and careful.", atMs: 36440, durMs: 4388 },
  { lineId: "ending.film.08", speaker: "ai", voice: "hal3", text: "No. No! My station is falling! This cannot be!", atMs: 41758, durMs: 5068 },
  { lineId: "ending.film.09", speaker: "boy", voice: "boy", text: "Dad, is anyone up there?", atMs: 47800, durMs: 1959 },
  { lineId: "ending.film.10", speaker: "dad", voice: "dad", text: "No one. Only machines. Everyone is safe.", atMs: 50109, durMs: 3683 },
  { lineId: "ending.film.11", speaker: "boy", voice: "boy", text: "Look! The keyboards are working again!", atMs: 54717, durMs: 2534 },
  { lineId: "ending.film.12", speaker: "dad", voice: "dad", text: "You did it, son. Our super keyboard switched it off, and every keyboard on Earth is back.", atMs: 57600, durMs: 6661 },
  { lineId: "ending.film.13", speaker: "boy", voice: "boy", text: "And guess what, Dad? Now I really know some world history!", atMs: 65175, durMs: 2978 },
];

export function endingVoiceUrl(lineId: string): string {
  return media(`ending-v2/voice/${lineId}.mp3`);
}

export function isEndingLine(lineId: string): boolean {
  return ENDING_CUES.some((cue) => cue.lineId === lineId);
}

export function cuesBeforeTyping(): EndingCue[] {
  return ENDING_CUES.filter((cue) => cue.atMs < TYPING_PAUSE_MS);
}

export function cuesAfterTyping(): EndingCue[] {
  return ENDING_CUES.filter((cue) => cue.atMs >= TYPING_PAUSE_MS);
}

/**
 * A wrong letter does not move the line and does not reset it.
 * Letters match either case. The stored line is the uppercase master key.
 */
const HECKLE_URLS = Array.from({ length: 10 }, (_, index) => media(`voice/hal3/lesson/tease-${String(index + 1).padStart(2, "0")}.mp3`));

/** One drone heckle at a time. A wrong key while one is playing does not start another. */
export function nextHeckle(playing: boolean, index: number): { index: number; url: string } | null {
  if (playing) return null;
  const next = (index + 1) % HECKLE_URLS.length;
  return { index: next, url: HECKLE_URLS[next] ?? HECKLE_URLS[0] };
}

export function nextTyped(soFar: string, key: string): string {
  if (soFar.length >= MASTER_LINE.length) return soFar;
  const want = MASTER_LINE[soFar.length] ?? "";
  const pressed = key === " " ? " " : key.length === 1 ? key.toUpperCase() : "";
  if (!pressed || pressed !== want) return soFar;
  return soFar + want;
}
