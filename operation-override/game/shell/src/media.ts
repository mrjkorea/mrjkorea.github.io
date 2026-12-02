/** Live paintings and the six sound effects. Relative to oo-game-try/index.html. */
export const ASSET_BASE = "../operation-override/assets";

/**
 * Test media pushed for this folder only.
 * Absolute so a local static server of the Pages repo still reaches the files.
 */
export const MEDIA_BASE = "https://mrjkorea.github.io/operation-override-media/game-try";

export function asset(path: string): string {
  const clean = path.replace(/^\//, "");
  return `${ASSET_BASE}/${clean}`;
}

export function media(path: string): string {
  const clean = path.replace(/^\//, "");
  return `${MEDIA_BASE}/${clean}`;
}

export const BALLOON_URL = media("sprites/balloon-map.webp");
export const MAGNET_URL = media("sprites/dad-magnet.webp");
export const DRONE_HOLD_URL = media("sprites/drone-holds-keycap.webp");

export const SFX = {
  click: asset("audio/sfx/click.mp3"),
  right: asset("audio/sfx/right.mp3"),
  wrong: asset("audio/sfx/wrong.mp3"),
  win: asset("audio/sfx/win.mp3"),
  step: asset("audio/sfx/step.mp3"),
  blip: asset("audio/sfx/blip.mp3"),
};
