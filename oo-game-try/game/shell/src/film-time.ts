/**
 * How long to wait before a spoken line, in milliseconds.
 * A missing at_ms, or no film clock, waits 0 so the line is not left silent.
 */
export function cueDelayMs(atMs: number | null | undefined, filmTimeMs: number | null): number {
  if (atMs == null || !Number.isFinite(atMs) || atMs <= 0) return 0;
  if (filmTimeMs == null || !Number.isFinite(filmTimeMs)) return 0;
  return Math.max(0, atMs - filmTimeMs);
}

/** Resolve when the film reaches atMs, ends, stalls, or the line is cancelled. */
export function waitForFilmTime(video: HTMLMediaElement, atMs: number, cancelled: () => boolean): Promise<void> {
  if (!(atMs > 0)) return Promise.resolve();
  return new Promise((resolve) => {
    const started = performance.now();
    let timer = 0;
    const done = () => {
      window.clearTimeout(timer);
      video.removeEventListener("ended", done);
      resolve();
    };
    const tick = () => {
      if (cancelled() || video.ended || cueDelayMs(atMs, video.currentTime * 1000) === 0) {
        done();
        return;
      }
      const waited = performance.now() - started;
      if (video.paused && video.currentTime === 0 && waited > 400) {
        if (video.error) {
          done();
          return;
        }
        void video.play?.().catch(() => undefined);
        if (waited > 8000) {
          done();
          return;
        }
      }
      if (waited > atMs + 4000) {
        done();
        return;
      }
      timer = window.setTimeout(tick, 40);
    };
    video.addEventListener("ended", done);
    tick();
  });
}
