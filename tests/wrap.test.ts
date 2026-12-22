import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { chopped, dumpling, sceneArt } from "@/data/figma-art";
import { screens } from "@/features/final/content";
import { wrapChoices, wrapOutcome } from "@/features/final/wrap-choices";
import type { Trip } from "@/features/final/progress";

const trip = (actions: Record<string, string[]>) =>
  ({ telemetry: Object.fromEntries(Object.entries(actions).map(([k, a]) => [k, { before: {}, actions: a }])) }) as unknown as Trip;

describe("wrap decisions (same definitions in wrap-2 and wrap-3)", () => {
  it("uses the latest choice per step, including replays", () => {
    const c = wrapChoices(trip({ WRAP1: ["amount-2", "place-0", "amount-1"], WRAP3: ["pinch", "pinch", "pleat-2"], WRAP4: ["seal-0"] }));
    expect(c).toEqual({ amount: 1, place: 0, pleat: 2, seal: 0 });
  });
  it("accepts every fold and pleat variant and only flags real wrapping problems", () => {
    for (const fold of [0, 1]) for (const pleat of [0, 3, 9]) expect(wrapOutcome({ amount: 1, place: 0, fold, pleat, seal: 0 })).toBe("sealed");
    expect(wrapOutcome({ amount: 1, seal: 1 })).toBe("sealed");
    expect(wrapOutcome({ amount: 1, seal: 2 })).toBe("open_edge");
    expect(wrapOutcome({ amount: 2, place: 1, seal: 0 })).toBe("too_full");
    expect(wrapOutcome({ amount: 2, place: 0, seal: 0 })).toBe("plump");
    expect(wrapOutcome({ amount: 0, seal: 0 })).toBe("light");
  });
});

describe("dumpling pictures", () => {
  it("has its own cut picture for all six Figma recipes, whatever the picking order", () => {
    for (const recipe of [[0, 1], [2, 8], [3, 4], [2, 5], [0, 6], [3, 7]]) {
      expect(dumpling(recipe, "cut")).toBe(dumpling([...recipe].reverse(), "cut"));
      for (const stage of ["filled", "folded", "pleated", "sealed", "cut"] as const)
        expect(existsSync("public" + dumpling(recipe, stage)), recipe + " " + stage).toBe(true);
    }
  });
  it("never shows another recipe's filling for a mix without pictures", () => {
    expect(dumpling([0, 1, 4], "cut")).toBeUndefined();
    expect(dumpling([5], "filled")).toBeUndefined();
    for (const file of chopped) expect(existsSync("public" + file)).toBe(true);
  });
  it("reads decisions from wrap-3 records and ignores its movements", () => {
    expect(wrapChoices(trip({ WRAP1: ["amount-0", "place-1", "w3-miss", "w3-fill"], WRAP2: ["fold-1", "w3-fold"], WRAP3: ["pinch", "pleat-1"], WRAP4: ["seal-2"] })))
      .toEqual({ amount: 0, place: 1, fold: 1, pleat: 1, seal: 2 });
    expect(wrapChoices(trip({ WRAP3: ["pinch"], WRAP4: ["w3-seal-1"] }))).toEqual({});
  });
  it("points every scene drawing at a real file", () => {
    for (const id of screens) {
      const art = sceneArt(id);
      if (art) expect(existsSync("public" + art.src), id).toBe(true);
    }
  });
});
