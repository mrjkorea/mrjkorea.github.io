import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { filmUrl, listedStills, parseClips, resolveListedUrl } from "./clips";
import { countdownSeconds, finalLineUsesTimer, firstResumePart, lessonUrls, placeParts, resumePoint, shouldSkipPart } from "./flow";
import { KEYCAP_LABELS, keycapLabel, storyOrder } from "./places";
import { ENDING_CUES, ENDING_FILM_URL, MASTER_LINE } from "./ending";
import { endingParts, loadBundledScript } from "./script";
import { fallbackStill } from "./stills";
import { stealForLesson, stealPlaces } from "./steal";
import { teacherPasswordOk } from "./teacher";
import { PLACE_PARTS } from "./travel";
import { voiceUrls } from "./voice";

describe("story order", () => {
  it("starts at the opening and never offers getting-started typing", () => {
    const order = storyOrder();
    expect(order[0]).toBe("opening");
    expect(order).not.toContain("L00");
    expect(order).not.toContain("FINAL");
    expect(order.filter((id) => id.startsWith("L"))).toHaveLength(40);
    expect(order.filter((id) => id.startsWith("R"))).toHaveLength(10);
    expect(order.at(-1)).toBe("ending");
    expect(order.indexOf("R01")).toBe(order.indexOf("L04") + 1);
    expect(order.indexOf("R10")).toBe(order.indexOf("L40") + 1);
  });

  it("plays a place as balloon, arrival, history, greeting, friend loop, lesson, key won, goodbye", () => {
    expect(PLACE_PARTS).toEqual(["fly", "arrival", "history", "greet", "key", "lesson", "won", "bye"]);
    expect(placeParts()).not.toContain("walk");
    expect(GETTING_STARTED_PRESENT).toBe(false);
  });

  it("has no countdown on the final line", () => {
    expect(finalLineUsesTimer()).toBe(false);
    expect(countdownSeconds()).toBe(0);
    const parts = endingParts(loadBundledScript());
    const lines = [...parts.before, ...parts.after];
    const ids = lines.map((line) => line.lineId);
    expect(ids).toEqual(ENDING_CUES.map((cue) => cue.lineId));
    expect(parts.before.map((line) => line.lineId)).toContain("ending.film.07");
    expect(parts.after.map((line) => line.lineId)).toContain("ending.film.08");
    expect(lines.some((line) => /sixty|countdown|time is up/i.test(line.text))).toBe(false);
    expect(ENDING_FILM_URL).toContain("ending-v2/ending-film.mp4");
    expect(MASTER_LINE).toBe("SUDO OVERRIDE SHUT DOWN ALL ROGUE AI NETWORKS NOW");
    const source = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
    expect(source).not.toContain("ui.final.timeout");
    expect(source).not.toContain("showFinalLine");
  });
});

const GETTING_STARTED_PRESENT = readFileSync(new URL("./main.ts", import.meta.url), "utf8").includes("gettingStarted");

describe("pictures", () => {
  it("uses the new arrival and key-won stills, not the old ones", () => {
    const arrival = fallbackStill("arrival", "01-france", undefined, 0);
    const won = fallbackStill("key-won", "01-france", undefined, 0);
    expect(arrival).toContain("stills/01-france/arrival-start.webp");
    expect(won).toContain("stills/01-france/key-won-start.webp");
    expect(arrival.endsWith("/arrival.webp")).toBe(false);
    expect(won.endsWith("/key-won.webp")).toBe(false);
  });

  it("draws a keyboard letter on the keycap", () => {
    expect(KEYCAP_LABELS).toHaveLength(40);
    expect(keycapLabel("L01")).toBe("F");
    expect(keycapLabel("L40")).toBe("X");
    expect(keycapLabel("L10")).toBe("TH");
    expect(KEYCAP_LABELS.join(" ").toLowerCase()).not.toContain("door");
  });

  it("keeps the eight steal styles", () => {
    expect(stealPlaces()).toHaveLength(40);
    expect(stealForLesson("L01").style).toBe("claws");
    expect(stealForLesson("L02").style).toBe("rope");
    expect(stealForLesson("L40").style).toBe("bubble");
  });
});

describe("contract files", () => {
  it("plays a film only when clips.json lists a url", () => {
    const clips = parseClips({
      version: 1,
      films: {
        "01-france/arrival": { url: "https://example.test/arrival.mp4", accepted: false },
        "01-france/key-won": null,
      },
      stills: { "01-france/key-won": "https://example.test/key.webp" },
    });
    expect(filmUrl(clips, "01-france", "arrival")).toBe("https://example.test/arrival.mp4");
    expect(filmUrl(clips, "01-france", "key-won")).toBeNull();
    expect(filmUrl(clips, "01-france", "greeting")).toBeNull();
    expect(resolveListedUrl("../operation-override-media/game-try/films/opening-film.mp4")).toBe(
      "https://mrjkorea.github.io/operation-override-media/game-try/films/opening-film.mp4",
    );
    expect(listedStills({
      stills: { "ending/ending": ["../operation-override-media/game-try/ending/end-station.webp"] },
    }, "ending", "ending")[0]).toContain("end-station.webp");
  });

  it("points the lesson iframe at the embedded player, then the published fallback", () => {
    const urls = lessonUrls("L01", "ar");
    expect(urls.preferred).toBe("lessons/play.html?id=L01&embed=1&lang=ar");
    expect(urls.fallback).toContain("../oo-lessons-try/play.html?id=L01");
    expect(urls.fallback).toContain("embed=1");
  });

  it("falls back to the live voice file", () => {
    const urls = voiceUrls({}, {
      playOrder: 1,
      section: "01-france",
      lineId: "01-france.arrive.01",
      speaker: "ai",
      text: "Hello",
      audioFile: "audio/01-france/01-france.arrive.01.mp3",
      sceneFile: "01-france/arrival",
      sceneNote: "",
      atMs: null,
      flags: "",
    });
    expect(urls[0]).toBe("../operation-override/assets/audio/01-france/01-france.arrive.01.mp3");
  });

  it("keeps the teacher password", () => {
    expect(teacherPasswordOk(" MRJ43 ")).toBe(true);
    expect(teacherPasswordOk("nope")).toBe(false);
  });

  it("shows Skip on films and the balloon only when a teacher is signed in", () => {
    const teacher = readFileSync(new URL("./teacher.ts", import.meta.url), "utf8");
    const moment = readFileSync(new URL("./moment.ts", import.meta.url), "utf8");
    const ending = readFileSync(new URL("./ending-play.ts", import.meta.url), "utf8");
    const flight = readFileSync(new URL("./map-fly.ts", import.meta.url), "utf8");
    expect(teacher).toContain("export function teacherSignedIn");
    expect(teacher).toContain("MRJ_AUTH");
    expect(teacher).toContain("isTeacher");
    expect(moment).toContain("teacherSignedIn()");
    expect(ending).toContain("teacherSignedIn()");
    expect(flight).toContain("teacherSignedIn()");
  });
});

describe("one progress record", () => {
  it("shares oo-game-try-progress-v1 and does not check only the stub", () => {
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
    const progress = readFileSync(new URL("./progress.ts", import.meta.url), "utf8");
    const flight = readFileSync(new URL("./map-fly.ts", import.meta.url), "utf8");
    expect(progress).toContain('export const PROGRESS_KEY = "oo-game-try-progress-v1"');
    expect(progress).toContain("oo-game-try-story-v1");
    expect(progress).not.toContain('const KEY = "oo-game-try-story-v1"');
    expect(main).toContain("markFinished");
    expect(main).not.toContain('source === "shell-stub"');
    expect(flight).toContain("visited: [...doneIds]");
    expect(main).not.toContain("ui.final.timeout");
  });
});

describe("build script", () => {
  it("writes the test game and does not deploy the live site", () => {
    const source = readFileSync(new URL("../scripts/build-game-try.mjs", import.meta.url), "utf8");
    expect(source).toContain("oo-game-try");
    expect(source).not.toContain("deploy-pages");
  });
});

describe("student resume", () => {
  it("continues at the saved place and skips earlier parts", () => {
    expect(firstResumePart("L01")).toBe("fly");
    expect(firstResumePart("R01")).toBe("review");
    const point = resumePoint({
      doneIds: ["opening"],
      resume: { id: "L01", part: "history" },
    });
    expect(point).toEqual({ id: "L01", part: "history" });
    expect(shouldSkipPart("L01", "fly", "history")).toBe(true);
    expect(shouldSkipPart("L01", "arrival", "history")).toBe(true);
    expect(shouldSkipPart("L01", "history", "history")).toBe(false);
    expect(shouldSkipPart("L01", "lesson", "history")).toBe(false);
    const nextPlace = resumePoint({ doneIds: ["opening", "L01"], resume: { id: "L01", part: "bye" } });
    expect(nextPlace.id).toBe("L02");
    expect(nextPlace.part).toBe("fly");
  });
});

