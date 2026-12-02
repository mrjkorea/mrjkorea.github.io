import { describe, expect, it } from "vitest";
import {
  ENDING_CUES,
  MASTER_LINE,
  TYPING_PAUSE_MS,
  cuesAfterTyping,
  cuesBeforeTyping,
  endingVoiceUrl,
  nextHeckle,
  nextTyped,
  typingHoldMs,
} from "./ending";

describe("ending v2", () => {
  it("plays all 13 lines from the cues and keeps the pause before the station falls", () => {
    expect(ENDING_CUES).toHaveLength(13);
    expect(cuesBeforeTyping().map((cue) => cue.lineId)).toContain("ending.film.07");
    expect(cuesAfterTyping()[0]?.lineId).toBe("ending.film.08");
    expect(cuesAfterTyping()[0]?.atMs).toBeGreaterThan(TYPING_PAUSE_MS);
    expect(typingHoldMs()).toBeLessThan(TYPING_PAUSE_MS);
    expect(ENDING_CUES.every((cue) => !/sixty|countdown/i.test(cue.text))).toBe(true);
    expect(endingVoiceUrl("ending.film.06")).toContain("ending-v2/voice/ending.film.06.mp3");
  });

  it("waits on a wrong letter and accepts the master key in either case", () => {
    expect(nextTyped("", "x")).toBe("");
    expect(nextTyped("", " ")).toBe("");
    expect(nextTyped("", "s")).toBe("S");
    expect(nextTyped("S", "s")).toBe("S");
    let typed = "";
    for (const letter of MASTER_LINE) typed = nextTyped(typed, letter.toLowerCase());
    expect(typed).toBe(MASTER_LINE);
    expect(nextTyped(MASTER_LINE, "a")).toBe(MASTER_LINE);
    const first = nextHeckle(false, -1);
    expect(first?.url).toContain("voice/hal3/lesson/tease-01.mp3");
    expect(nextHeckle(true, first?.index ?? 0)).toBeNull();
    expect(nextHeckle(false, first?.index ?? 0)?.url).toContain("tease-02.mp3");
  });
});