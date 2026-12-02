import { describe, expect, it } from "vitest";
import { playCuedLines } from "./moment";

function installWindow(): void {
  Object.assign(globalThis, { window: globalThis });
}

function filmClock() {
  let time = 0;
  return {
    get currentTime() {
      return time;
    },
    set currentTime(value: number) {
      time = value;
    },
    paused: false,
    ended: false,
    addEventListener() {},
    removeEventListener() {},
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

describe("greeting lines follow the film clock", () => {
  it("starts the snatch at 3s and the next line at 5s while the previous voice is still playing", async () => {
    installWindow();
    const film = filmClock();
    const shown: number[] = [];
    playCuedLines({
      lines: [{ atMs: null }, { atMs: 3000 }, { atMs: 5000 }, { atMs: null }],
      film: () => film as unknown as HTMLMediaElement,
      cancelled: () => false,
      stopVoice: () => undefined,
      present: (index) => shown.push(index),
      playVoice: () => new Promise(() => undefined),
      onDone: () => undefined,
    });
    await delay(30);
    expect(shown).toEqual([0]);
    film.currentTime = 3;
    await delay(80);
    expect(shown).toEqual([0, 1]);
    film.currentTime = 5;
    await delay(80);
    expect(shown).toEqual([0, 1, 2]);
  });

  it("plays the next line after the voice when there is no film clock", async () => {
    installWindow();
    const shown: number[] = [];
    let release: () => void = () => undefined;
    playCuedLines({
      lines: [{ atMs: null }, { atMs: 3000 }],
      film: () => null,
      cancelled: () => false,
      stopVoice: () => undefined,
      present: (index) => shown.push(index),
      playVoice: () => new Promise((resolve) => {
        release = resolve;
      }),
      onDone: () => undefined,
    });
    await delay(20);
    expect(shown).toEqual([0]);
    release();
    await delay(20);
    expect(shown).toEqual([0, 1]);
  });
});
