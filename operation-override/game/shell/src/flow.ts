import { storyOrder } from "./places";
import { PLACE_PARTS } from "./travel";

/** Students never see the old home-row lesson. */
export const GETTING_STARTED_ID = "";

/** The last line is not a timed typing challenge. */
export function finalLineUsesTimer(): boolean {
  return false;
}

export function countdownSeconds(): number {
  return 0;
}

export function placeParts(): readonly string[] {
  return PLACE_PARTS;
}

export function nextStoryId(current: string): string | null {
  const order = storyOrder();
  const index = order.indexOf(current);
  if (index < 0 || index >= order.length - 1) return null;
  return order[index + 1] ?? null;
}

/** In order, with no teacher wait: the next id opens when the one before it is finished. */
export function canOpenInOrder(done: readonly string[], id: string): boolean {
  const order = storyOrder();
  const index = order.indexOf(id);
  if (index <= 0) return index === 0;
  const previous = order[index - 1];
  return previous ? done.includes(previous) : false;
}

export function isLessonId(id: string): boolean {
  return /^L\d{2}$/.test(id);
}

export function isReviewId(id: string): boolean {
  return /^R\d{2}$/.test(id);
}

/**
 * Published lesson player, until oo-game-try/lessons/play.html exists.
 * "Index" / "All lessons" inside that page navigates away from play.html.
 * The shell treats that navigation as leave.
 * When lessons/play.html is present it is used, and embed=1 posts
 * oo-lesson-done / oo-lesson-leave.
 */
export function lessonUrls(id: string, lang: string): { preferred: string; fallback: string } {
  const query = `id=${encodeURIComponent(id)}&embed=1&lang=${encodeURIComponent(lang)}`;
  return {
    preferred: `lessons/play.html?${query}`,
    fallback: `../oo-lessons-try/play.html?${query}`,
  };
}

export const REVIEW_SHELL_PARTS = ["review", "lesson", "review-pass"] as const;

export function firstResumePart(id: string): string {
  if (id === "opening" || id === "ending") return id;
  if (isReviewId(id)) return "review";
  return "fly";
}

export function partsFor(id: string): readonly string[] {
  if (id === "opening") return ["opening"];
  if (id === "ending") return ["ending"];
  if (isReviewId(id)) return REVIEW_SHELL_PARTS;
  return PLACE_PARTS;
}

/** Map a shell part name to the teacher-panel part name when one exists. */
export function teacherPartName(part: string): string {
  const map: Record<string, string> = {
    fly: "flight",
    greet: "greeting",
    key: "friend",
    won: "key-won",
    review: "review-film",
    lesson: "meet",
  };
  return map[part] || part;
}

export function shouldSkipPart(id: string, part: string, resumePart: string | null | undefined): boolean {
  if (!resumePart) return false;
  const parts = partsFor(id);
  const at = parts.indexOf(part);
  const start = parts.indexOf(resumePart);
  return at >= 0 && start >= 0 && at < start;
}

export function resumePoint(progress: { doneIds: readonly string[]; resume?: { id: string; part: string } | null; cursor?: { id: string; part: string } | null }): { id: string; part: string } {
  const point = progress.resume || progress.cursor;
  if (point?.id && !progress.doneIds.includes(point.id)) {
    const parts = partsFor(point.id);
    const part = parts.includes(point.part) ? point.part : firstResumePart(point.id);
    return { id: point.id, part };
  }
  for (const id of storyOrder()) {
    if (!progress.doneIds.includes(id)) return { id, part: firstResumePart(id) };
  }
  return { id: "ending", part: "ending" };
}

