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
