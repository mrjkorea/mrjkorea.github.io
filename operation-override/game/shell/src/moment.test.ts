import { describe, expect, it } from "vitest";
import { planTimeline, placeSegments, runTimeline } from "./timeline";
import { loadBundledScript } from "./script";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function fakeFilm(durationS: number) {
  const film = {
    currentTime: 0,
    duration: durationS,
    paused: false,
    ended: false,
    play() {
      if (!this.ended) this.paused = false;
    },
    pause() {
      this.paused = true;
    },
  };
  const timer = setInterval(() => {
    if (film.paused || film.ended) return;
    film.currentTime = Math.min(durationS, film.currentTime + 0.02);
    if (film.currentTime >= durationS) film.ended = true;
  }, 20);
  return { film, stop: () => clearInterval(timer) };
}

describe("voice-first timeline", () => {
  it("never cuts a voice: the film holds at the next shot until the voice ends", async () => {
    const { film, stop } = fakeFilm(1.2);
    const log: string[] = [];
    let ended = 0;
    await runTimeline({
      lines: [{ atMs: 100 }, { atMs: 300 }, { atMs: null }],
      film: () => film,
      loop: false,
      gapMs: 50,
      cancelled: () => false,
      present: (index) => log.push(`start ${index} @${Math.round(film.currentTime * 1000)}`),
      playVoice: async (index) => {
        await delay(index === 0 ? 500 : 150);
        ended += 1;
        log.push(`end ${index} paused=${film.paused}`);
      },
    });
    stop();
    expect(ended).toBe(3);
    // line 0 talks for 500 ms but the film reaches 300 ms first: it is held there
    expect(log[1]).toBe("end 0 paused=true");
    expect(film.ended).toBe(true);
  });

  it("plans holds so every line plays in full and nothing starts past the film end", () => {
    const plan = planTimeline(
      [
        { id: "a", atMs: 300, durMs: 3800 },
        { id: "b", atMs: 2000, durMs: 2500 },
        { id: "c", atMs: 3500, durMs: 1500 },
        { id: "d", atMs: null, durMs: 4000 },
      ],
      6042,
    );
    expect(plan.problems).toEqual([]);
    expect(plan.cues.map((cue) => cue.filmAtMs)).toEqual([300, 2000, 3500, 5350]);
    for (let i = 1; i < plan.cues.length; i += 1) expect(plan.cues[i].startMs).toBeGreaterThan(plan.cues[i - 1].endMs);
    expect(plan.totalMs).toBeGreaterThan(plan.cues[3].endMs);
    expect(planTimeline([{ id: "x", atMs: 9000, durMs: 1000 }], 6042).problems.length).toBe(1);
  });

  it("plays a place as landing, history, greeting, friend loop, key won, goodbye", () => {
    const script = loadBundledScript();
    const parts = placeSegments(script, "01-france");
    expect(parts.map((p) => p.part)).toEqual(["arrival", "history", "greeting", "friend-loop", "key-won", "friend-bye"]);
    expect(parts[0].lines.map((l) => l.lineId)).toEqual(["01-france.land.01", "01-france.land.02"]);
    expect(parts[3].loop).toBe(true);
    expect(parts[3].lines.map((l) => l.lineId)).toEqual(["01-france.greet.02", "01-france.key.01"]);
    expect(parts[5].lines.map((l) => l.lineId)).toEqual(["01-france.won.04"]);
    const all = script.filter((l) => /^\d\d-/.test(l.section));
    expect(all.some((l) => /hear about|let me tell you|let's talk about/i.test(l.text) && l.flags !== "DROPPED")).toBe(false);
  });
});
