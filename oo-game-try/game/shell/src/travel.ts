export type Spot = [number, number];

/**
 * Place parts, in order (3 Dec 2026). Travel between countries is fly (Dad's balloon), not a walk.
 * Landing, then the friend tells the history, then the friend walks up with the key and the drone
 * snatches it, then the friend talks on the friend loop, the lesson, the key won, and goodbye.
 */
export const PLACE_PARTS = ["fly", "arrival", "history", "greet", "key", "lesson", "won", "bye"] as const;

/**
 * Quadratic arc above the straight line between two map spots.
 * Screen y grows downward, so the middle of the path is the smaller y.
 */
export function flyArc(from: Spot, to: Spot, t: number): Spot {
  const clamped = Math.min(1, Math.max(0, t));
  const lift = Math.min(22, 7 + Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.22);
  const cx = (from[0] + to[0]) / 2;
  const cy = (from[1] + to[1]) / 2 - lift;
  const u = 1 - clamped;
  const x = u * u * from[0] + 2 * u * clamped * cx + clamped * clamped * to[0];
  const y = u * u * from[1] + 2 * u * clamped * cy + clamped * clamped * to[1];
  return [x, y];
}

/** The drone leads along the same arc and sits a little higher than the balloon. */
export function droneArc(from: Spot, to: Spot, t: number): Spot {
  const lead = flyArc(from, to, Math.min(1, t + 0.16));
  return [lead[0], lead[1] - 3.2];
}
