import { describe, expect, it } from "vitest";
import { createScreenRecorder, finalContentVersion } from "@/features/final/telemetry";
import { emptyTrip, progress, type Trip } from "@/features/final/progress";

const pre = Array.from({ length: 10 }, () => 0);
const base: Trip = { ...emptyTrip, screen: "L01", revision: 5, pre, breakfast: "P1A", quantity: 1 };

function clock() {
  let t = 0;
  return { now: () => t, advance: (ms: number) => { t += ms; } };
}

describe("final-flow telemetry", () => {
  it("separates behaviour before and after feedback and keeps first and final answers", () => {
    const c = clock();
    const r = createScreenRecorder("L01", c.now);
    r.start(true);
    c.advance(3000); r.audio("w0");
    c.advance(1000); r.audio("w0");
    r.pick(0); r.pick(1); r.change(); r.pick(1);
    c.advance(2000); r.submit([0, 1]);
    r.feedback();
    c.advance(4000); r.audio("w3"); r.pick(1); r.pick(3);
    r.submit([1, 3]);
    const patch = r.withTelemetry(base, { screen: "D5" });
    const t = patch.telemetry!.L01!;
    expect(t.contentVersion).toBe(finalContentVersion);
    expect(t.minigameVersion).toBe("sentence-2");
    expect(t.before).toEqual({ activeMs: 6000, audio: { w0: 2 }, picks: [0, 1, 1], changes: 1, submissions: [[0, 1]] });
    expect(t.after).toEqual({ activeMs: 4000, audio: { w3: 1 }, picks: [1, 3], submissions: [[1, 3]] });
    expect(t.feedbackViews).toBe(1);
    expect(progress.safeParse({ ...base, ...patch }).success).toBe(true);
  });

  it("caps idle time and ignores hidden time", () => {
    const c = clock();
    const r = createScreenRecorder("PRE1", c.now);
    r.start(true);
    c.advance(5 * 60_000); r.pick(2); // 5 minutes idle counts as 60 s
    r.visible(false);
    c.advance(10 * 60_000); r.visible(true); // hidden time not counted
    c.advance(1000); r.submit([2]);
    expect(r.withTelemetry({ ...base, screen: "PRE1", pre: [] }).telemetry!.PRE1!.before.activeMs).toBe(61_000);
  });

  it("counts later visits as post-feedback once feedback was seen", () => {
    const c = clock();
    const first = createScreenRecorder("F03", c.now);
    first.start(true);
    first.submit([1]); first.feedback();
    const afterFirst = { ...base, screen: "F03" as const, ...first.withTelemetry({ ...base, screen: "F03" }) };
    const second = createScreenRecorder("F03", c.now);
    second.start(true);
    second.submit([3]);
    const t = second.withTelemetry(afterFirst).telemetry!.F03!;
    expect(t.visits).toBe(2);
    expect(t.before.submissions).toEqual([[1]]);
    expect(t.after?.submissions).toEqual([[3]]);
  });

  it("records mini-game action sequences and outcome, and stamps new trips only", () => {
    const r = createScreenRecorder("WRAP3", () => 0);
    r.start(true);
    r.action("fill_more"); r.action("fold_half"); r.action("pinch_edge"); r.outcome("sealed");
    const patch = r.withTelemetry({ ...base, screen: "WRAP3" });
    expect(patch.telemetry!.WRAP3).toMatchObject({ actions: ["fill_more", "fold_half", "pinch_edge"], outcome: "sealed", minigameVersion: "wrap-3" });
    expect(patch.contentVersion).toBeUndefined();
    expect(createScreenRecorder("S3", () => 0).withTelemetry({ ...emptyTrip }).contentVersion).toBe(finalContentVersion);
  });

  it("rejects free text and unknown keys in telemetry", () => {
    const bad = { ...base, telemetry: { L01: { contentVersion: finalContentVersion, visits: 1, before: { note: "hello" } } } };
    expect(progress.safeParse(bad).success).toBe(false);
    const badKey = { ...base, telemetry: { L01: { contentVersion: "has space", visits: 1, before: {} } } };
    expect(progress.safeParse(badKey).success).toBe(false);
  });
});
