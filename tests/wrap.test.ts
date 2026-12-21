import { describe, expect, it } from "vitest";
import { wrapChoices, wrapOutcome } from "@/features/final/Wrap";
import type { Trip } from "@/features/final/progress";

const trip = (actions: Record<string, string[]>) =>
  ({ telemetry: Object.fromEntries(Object.entries(actions).map(([k, a]) => [k, { before: {}, actions: a }])) }) as unknown as Trip;

describe("dumpling wrap decisions", () => {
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
