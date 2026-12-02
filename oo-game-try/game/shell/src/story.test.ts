import { describe, expect, it } from "vitest";
import { greetingLines, loadBundledScript } from "./script";
import { droneArc, flyArc } from "./travel";
import { cueDelayMs } from "./film-time";

const script = loadBundledScript();
const byId = new Map(script.map((line) => [line.lineId, line]));

describe("balloon travel and the PR2 script", () => {
  it("arcs the balloon above the straight path and lets the drone lead", () => {
    const from: [number, number] = [10, 50];
    const to: [number, number] = [80, 62];
    expect(flyArc(from, to, 0)).toEqual([10, 50]);
    expect(flyArc(from, to, 1)[0]).toBeCloseTo(80);
    expect(flyArc(from, to, 1)[1]).toBeCloseTo(62);
    expect(flyArc(from, to, 0.5)[1]).toBeLessThan((50 + 62) / 2);
    expect(droneArc(from, to, 0)[1]).toBeLessThan(flyArc(from, to, 0)[1]);
  });

  it("waits for at_ms only when a film clock exists", () => {
    expect(cueDelayMs(null, 0)).toBe(0);
    expect(cueDelayMs(3000, null)).toBe(0);
    expect(cueDelayMs(3000, 1000)).toBe(2000);
  });

  it("keeps the balloon arrival and the magnet win in the fallback script", () => {
    const arrive = script.filter((line) => line.lineId.endsWith(".arrive.01"));
    const won = script.filter((line) => line.lineId.endsWith(".won.02"));
    expect(arrive).toHaveLength(40);
    expect(arrive.every((line) => line.sceneNote.includes("hot air balloon"))).toBe(true);
    expect(won.every((line) => line.sceneNote.includes("Dad's magnet"))).toBe(true);
    expect(byId.get("opening.film.17")?.text).toContain("balloon");
    expect(byId.get("01-france.arrive.01")?.atMs).toBe(2000);
  });

  it("plays the steal in the greeting film, after the friend's hello", () => {
    for (const folder of new Set(script.filter((l) => l.lineId.endsWith(".arrive.01")).map((l) => l.section))) {
      const ids = greetingLines(script, folder).map((l) => l.lineId);
      expect(ids.slice(0, 4)).toEqual([`${folder}.greet.01`, `${folder}.arrive.01`, `${folder}.arrive.02`, `${folder}.arrive.03`]);
      expect(byId.get(`${folder}.arrive.01`)?.sceneFile).toBe(`${folder}/greeting`);
      expect(byId.get(`${folder}.arrive.02`)?.atMs).toBe(3500);
    }
  });
});
