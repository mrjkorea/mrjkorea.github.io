import { beforeEach, describe, expect, it } from "vitest";
import { PROGRESS_KEY, loadProgress, markDone, rememberLessonPlay, rememberResume, undoDone } from "./progress";

const LEGACY = "oo-game-try-story-v1";

function installMemory(): Map<string, string> {
  const box = new Map<string, string>();
  const storage = {
    getItem: (key: string) => (box.has(key) ? box.get(key)! : null),
    setItem: (key: string, value: string) => {
      box.set(key, String(value));
    },
    removeItem: (key: string) => {
      box.delete(key);
    },
    clear: () => box.clear(),
    key: (index: number) => [...box.keys()][index] ?? null,
    get length() {
      return box.size;
    },
  };
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  return box;
}

describe("progress", () => {
  let box: Map<string, string>;

  beforeEach(() => {
    box = installMemory();
  });

  it("migrates the old story key once and keeps teacher fields", () => {
    box.set(LEGACY, JSON.stringify({ version: 1, language: "ko", doneIds: ["opening", "L01"], soundOn: false }));
    box.set(PROGRESS_KEY, JSON.stringify({
      version: 1,
      finished: { L02: true },
      checked: { L02: true },
      partReached: { L02: 3 },
      cursor: { id: "L02", part: "greeting" },
      lock: true,
    }));
    const progress = loadProgress();
    expect(box.has(LEGACY)).toBe(false);
    expect(progress.language).toBe("ko");
    expect(progress.soundOn).toBe(false);
    expect(progress.doneIds).toEqual(expect.arrayContaining(["opening", "L01", "L02"]));
    expect(progress.finished.L01).toBe(true);
    expect(progress.checked.L02).toBe(true);
    expect(progress.partReached.L02).toBe(3);
    expect(progress.cursor).toEqual({ id: "L02", part: "greeting" });
    expect(progress.lock).toBe(true);
    const disk = JSON.parse(box.get(PROGRESS_KEY) || "{}") as { doneIds: string[]; lock: boolean; teacher?: boolean };
    expect(disk.doneIds).toEqual(expect.arrayContaining(["opening", "L01", "L02"]));
    expect(disk.lock).toBe(true);
    expect(disk.teacher).toBeUndefined();
    loadProgress();
    expect(box.has(LEGACY)).toBe(false);
  });

  it("writes doneIds onto the shared key without dropping a check", () => {
    box.set(PROGRESS_KEY, JSON.stringify({ version: 1, checked: { L01: true }, lock: false, language: "en" }));
    const progress = loadProgress();
    markDone(progress, "opening");
    const disk = JSON.parse(box.get(PROGRESS_KEY) || "{}") as {
      doneIds: string[];
      finished: Record<string, boolean>;
      checked: Record<string, boolean>;
      language: string;
    };
    expect(disk.doneIds).toContain("opening");
    expect(disk.finished.opening).toBe(true);
    expect(disk.checked.L01).toBe(true);
    expect(disk.language).toBe("en");
    undoDone(progress, "opening");
    const after = JSON.parse(box.get(PROGRESS_KEY) || "{}") as { doneIds: string[]; finished: Record<string, boolean> };
    expect(after.doneIds).not.toContain("opening");
    expect(after.finished.opening).toBeUndefined();
  });

  it("stores the resume point and the lesson word in the shared record", () => {
    const progress = loadProgress();
    progress.language = "en";
    rememberResume(progress, "L01", "history", "history");
    rememberLessonPlay(progress, "L01", {
      stageIndex: 0,
      itemIndex: 1,
      keyIndex: 2,
      phase: "play",
      film: "",
      beat: "",
      fatherHeard: true,
      picturePrefix: "",
      completed: 1,
      teaseIndex: 0,
      happyIndex: 0,
      upsetIndex: 0,
    });
    const disk = JSON.parse(box.get(PROGRESS_KEY) || "{}") as {
      resume: { id: string; part: string };
      cursor: { id: string; part: string };
      lessonPlay: { L01: { itemIndex: number; keyIndex: number; phase: string } };
      updatedAt: number;
    };
    expect(disk.resume).toEqual({ id: "L01", part: "history" });
    expect(disk.cursor).toEqual({ id: "L01", part: "history" });
    expect(disk.lessonPlay.L01.itemIndex).toBe(1);
    expect(disk.lessonPlay.L01.keyIndex).toBe(2);
    expect(disk.lessonPlay.L01.phase).toBe("play");
    expect(disk.updatedAt).toBeGreaterThan(0);
    const again = loadProgress();
    expect(again.resume).toEqual({ id: "L01", part: "history" });
    expect(again.lessonPlay.L01.itemIndex).toBe(1);
    markDone(again, "L01");
    const after = loadProgress();
    expect(after.resume).toBeNull();
    expect(after.lessonPlay.L01).toBeUndefined();
    expect(after.doneIds).toContain("L01");
  });
});
