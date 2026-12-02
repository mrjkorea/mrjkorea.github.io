/**
 * Voice-first timing (3 Dec 2026).
 *
 * Every spoken line has a start time on the film clock (at_ms) that matches its shot.
 * A voice is never cut off. When the film reaches the next line's start while a voice is
 * still talking, the film holds (pauses) on that frame until the voice ends, then waits a
 * short gap, then goes on. A voice that runs past the end of the film keeps the last frame
 * on screen. A friend-loop film repeats while its lines play.
 *
 * This file has no imports, so the sound check (scripts/sound-check.mjs) and the films
 * index use the same rules as the game.
 */

export const GAP_MS = 350;
export const TAIL_MS = 500;
/** A line may not start this close to the end of its film. */
export const END_MARGIN_MS = 150;

export type Cue = { id: string; atMs: number | null; durMs: number };

export type PlannedCue = {
  id: string;
  /** Film time when the voice starts. */
  filmAtMs: number;
  /** Wall time from the start of the moment. */
  startMs: number;
  endMs: number;
};

export type Hold = { filmAtMs: number; startMs: number; ms: number; reason: "voice" | "end" };

export type Plan = {
  cues: PlannedCue[];
  holds: Hold[];
  totalMs: number;
  /** Film time at the end of the moment (the film is held on its last frame after it ends). */
  filmMs: number | null;
  problems: string[];
};

/**
 * Plan one moment. filmMs null means stills only (lines one after another).
 * loop true means the film repeats and at_ms is ignored.
 */
export function planTimeline(cues: readonly Cue[], filmMs: number | null, loop = false, gapMs = GAP_MS): Plan {
  const problems: string[] = [];
  const planned: PlannedCue[] = [];
  const holds: Hold[] = [];
  const timed = filmMs != null && filmMs > 0 && !loop;
  const len = timed ? (filmMs as number) : 0;
  let wall = 0;
  let film = 0; // film position at "wall"
  let paused = false; // held on a frame until the voice ends
  let voiceEnd = 0;
  const advance = (toWall: number) => {
    if (toWall <= wall) return;
    if (paused) holds.push({ filmAtMs: Math.round(film), startMs: Math.round(wall), ms: Math.round(toWall - wall), reason: "voice" });
    else if (timed) film = Math.min(len, film + (toWall - wall));
    wall = toWall;
  };
  const clampAt = (at: number | null, id: string): number | null => {
    if (!timed || at == null) return null;
    if (at > len - END_MARGIN_MS) {
      problems.push(`${id}: starts at ${at} ms, past the end of the ${len} ms film`);
      return Math.max(0, len - END_MARGIN_MS);
    }
    return at;
  };
  cues.forEach((cue, index) => {
    if (!(cue.durMs > 0)) problems.push(`${cue.id}: no voice (0 ms)`);
    const earliest = index === 0 ? 0 : voiceEnd + gapMs;
    const at = clampAt(cue.atMs, cue.id);
    advance(Math.max(wall, earliest)); // a held film stays held through the gap
    if (at != null) {
      paused = false;
      if (film < at) advance(wall + (at - film));
    }
    planned.push({ id: cue.id, filmAtMs: timed ? Math.round(film) : 0, startMs: Math.round(wall), endMs: Math.round(wall + Math.max(0, cue.durMs)) });
    voiceEnd = wall + Math.max(0, cue.durMs);
    if (!timed) return;
    const holdAt = holdPointMs(cues, index, len);
    if (!paused && holdAt != null && holdAt > film && wall + (holdAt - film) < voiceEnd) {
      // The film reaches the next shot while this voice talks: hold on that frame.
      advance(wall + (holdAt - film));
      paused = true;
    }
  });
  let total = cues.length === 0 ? 0 : voiceEnd + TAIL_MS;
  if (timed) {
    advance(Math.max(wall, voiceEnd));
    paused = false;
    const filmEndWall = wall + Math.max(0, len - film);
    total = Math.max(cues.length === 0 ? 0 : voiceEnd + 300, filmEndWall + 300);
    let lastVoice = 0;
    for (const item of planned) lastVoice = Math.max(lastVoice, item.endMs);
    const filmDoneWall = len + holds.reduce((sum, hold) => sum + hold.ms, 0);
    if (lastVoice > filmDoneWall) holds.push({ filmAtMs: len, startMs: Math.round(filmDoneWall), ms: Math.round(lastVoice - filmDoneWall), reason: "end" });
  }
  return { cues: planned, holds, totalMs: Math.round(total), filmMs: timed ? len : null, problems };
}

/** The picture holds this long before the next timed line, so it stays on the current shot. */
export const LEAD_MS = 300;

/** Film time where the picture must hold while cue[index] talks (null = play to the end). */
export function holdPointMs(cues: readonly { atMs?: number | null }[], index: number, filmMs: number): number | null {
  for (let j = index + 1; j < cues.length; j += 1) {
    const at = cues[j]?.atMs;
    if (at != null && at > 0) return Math.max(0, Math.min(at, filmMs - END_MARGIN_MS) - LEAD_MS);
  }
  return null;
}

export type SceneLine = {
  lineId: string;
  section: string;
  playOrder: number;
  atMs: number | null;
  flags: string;
};

export type PlacePart = "arrival" | "history" | "greeting" | "friend-loop" | "key-won" | "friend-bye";
export type FilmKind = "arrival" | "history-film" | "greeting" | "friend-loop" | "key-won";

export type Segment<L> = { part: PlacePart; film: FilmKind; loop: boolean; lines: L[] };

/** The order of one place (lesson comes between friend-loop and key-won). */
export const PLACE_ORDER = ["fly", "arrival", "history", "greeting", "friend-loop", "lesson", "key-won", "friend-bye"] as const;

function kindOf(lineId: string): string {
  return lineId.split(".")[1] ?? "";
}

function numOf(lineId: string): number {
  return Number(lineId.split(".")[2] ?? 0);
}

/** Lines for each filmed part of one place, in the order they play. */
export function placeSegments<L extends SceneLine>(all: readonly L[], folder: string): Segment<L>[] {
  const mine = all
    .filter((line) => line.section === folder && line.flags !== "PHONE-ONLY" && line.flags !== "DROPPED")
    .sort((a, b) => a.playOrder - b.playOrder);
  const pick = (test: (line: L) => boolean) => mine.filter(test);
  return [
    { part: "arrival", film: "arrival", loop: false, lines: pick((l) => kindOf(l.lineId) === "land") },
    { part: "history", film: "history-film", loop: false, lines: pick((l) => kindOf(l.lineId) === "hist") },
    {
      part: "greeting",
      film: "greeting",
      loop: false,
      lines: pick((l) => (kindOf(l.lineId) === "greet" && numOf(l.lineId) === 1) || kindOf(l.lineId) === "arrive"),
    },
    {
      part: "friend-loop",
      film: "friend-loop",
      loop: true,
      lines: pick((l) => (kindOf(l.lineId) === "greet" && numOf(l.lineId) >= 2) || kindOf(l.lineId) === "key"),
    },
    { part: "key-won", film: "key-won", loop: false, lines: pick((l) => kindOf(l.lineId) === "won" && numOf(l.lineId) <= 3) },
    { part: "friend-bye", film: "friend-loop", loop: true, lines: pick((l) => kindOf(l.lineId) === "won" && numOf(l.lineId) >= 4) },
  ];
}

export function segmentFor<L extends SceneLine>(all: readonly L[], folder: string, part: PlacePart): Segment<L> {
  const found = placeSegments(all, folder).find((segment) => segment.part === part);
  return found ?? { part, film: "greeting", loop: false, lines: [] };
}

/** Which "Dad, where are we?" the boy says at place n (1-40). */
export function landVariant(n: number): number {
  return ((Math.max(1, n) - 1) % 8) + 1;
}

/** Review cinematic beats in the lesson player, each with one voice line. */
export const REVIEW_BEATS = ["zap", "transfer", "inside", "explode", "pop", "rebuild"] as const;
export const REVIEW_VOICE: Record<(typeof REVIEW_BEATS)[number], string> = {
  zap: "review.zap.01",
  transfer: "review.transfer.01",
  inside: "review.inside.01",
  explode: "review.explode.01",
  pop: "review.pop.01",
  rebuild: "review.rebuild.01",
};

/* ---------- runtime (browser) ---------- */

export type FilmLike = {
  currentTime: number;
  duration: number;
  paused: boolean;
  ended: boolean;
  loop?: boolean;
  play?: () => Promise<void> | void;
  pause?: () => void;
};

function tick(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function filmMsOf(film: FilmLike): number {
  const d = Number(film.duration);
  return Number.isFinite(d) && d > 0 ? d * 1000 : Number.POSITIVE_INFINITY;
}

function resume(film: FilmLike): void {
  if (film.ended || !film.paused) return;
  try {
    const p = film.play?.();
    if (p && typeof (p as Promise<void>).catch === "function") (p as Promise<void>).catch(() => undefined);
  } catch {
    /* ignore */
  }
}

/** Wait until the film reaches atMs (or ends, stalls, or the moment is cancelled). */
async function reach(film: FilmLike, atMs: number, cancelled: () => boolean): Promise<void> {
  const started = Date.now();
  let lastTime = -1;
  let lastMove = Date.now();
  while (!cancelled()) {
    const now = film.currentTime * 1000;
    if (film.ended || now >= atMs - 30 || now >= filmMsOf(film) - END_MARGIN_MS) return;
    if (film.paused) resume(film);
    if (now !== lastTime) {
      lastTime = now;
      lastMove = Date.now();
    } else if (Date.now() - lastMove > 6000) {
      return; // the film is stuck; do not leave the line silent
    }
    if (Date.now() - started > atMs + 15000) return;
    await tick(30);
  }
}

/**
 * Play lines voice-first on the film clock. Resolves when the last voice has ended and the
 * film has finished (non-loop) or after a short tail (loop / no film).
 */
export async function runTimeline(args: {
  lines: readonly { atMs?: number | null }[];
  film: () => FilmLike | null;
  loop: boolean;
  cancelled: () => boolean;
  present: (index: number) => void;
  playVoice: (index: number) => Promise<void>;
  gapMs?: number;
}): Promise<void> {
  const gap = args.gapMs ?? GAP_MS;
  let held = false;
  for (let index = 0; index < args.lines.length; index += 1) {
    if (args.cancelled()) return;
    const at = args.lines[index]?.atMs;
    if (index > 0) await tick(gap);
    if (args.cancelled()) return;
    const film = args.film();
    if (film && !args.loop && at != null && at > 0) {
      held = false;
      resume(film);
      await reach(film, at, args.cancelled);
    } else if (film && !held) {
      resume(film);
    }
    if (args.cancelled()) return;
    args.present(index);
    let talking = true;
    const voice = args.playVoice(index).finally(() => {
      talking = false;
    });
    const live = args.film();
    const holdAt = live && !args.loop && !held ? holdPointMs(args.lines, index, filmMsOf(live)) : null;
    if (holdAt != null) {
      // Hold the picture at the end of this shot until this voice is done.
      void (async () => {
        while (talking && !args.cancelled()) {
          const now = args.film();
          if (!now) return;
          if (!now.paused && now.currentTime * 1000 >= holdAt - 20) {
            now.pause?.();
            held = true;
            return;
          }
          await tick(25);
        }
      })();
    }
    await voice;
  }
  held = false;
  if (args.cancelled()) return;
  const film = args.film();
  if (film && !args.loop) {
    resume(film);
    const left = filmMsOf(film) - film.currentTime * 1000;
    const cap = Date.now() + (Number.isFinite(left) ? left + 2000 : 3000);
    while (!args.cancelled() && !film.ended && Date.now() < cap) {
      if (film.paused) resume(film);
      await tick(50);
    }
    await tick(300);
  } else {
    await tick(TAIL_MS);
  }
}
