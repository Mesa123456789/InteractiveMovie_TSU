import { describe, expect, it } from "vitest";
import { questions, screens } from "@/features/final/content";
import { emptyTrip, missions, progress } from "@/features/final/progress";

describe("final Flow", () => {
  it("keeps the same four choices in a different post-test order", () => {
    expect(questions).toHaveLength(10);
    expect(missions).toHaveLength(10);
    for (const question of questions) {
      expect([...question.post].sort()).toEqual([0, 1, 2, 3]);
      expect(question.post[question.correct]).not.toBe(question.correct);
      expect(question.choices[question.correct]).toBeTruthy();
    }
  });

  it("only resumes on an actual stage with the corresponding answer count", () => {
    expect(new Set(screens).size).toBe(102);
    for (const screen of ["S1", "S2", "D3", "PRE2", "RESULT", "X2"]) {
      expect(progress.safeParse({ ...emptyTrip, screen }).success).toBe(false);
    }
    expect(progress.safeParse({ ...emptyTrip, screen: "PRE2", pre: [1] }).success).toBe(true);
  });

  it("rejects private text and repeated tickets", () => {
    expect(progress.safeParse({ ...emptyTrip, wish: "ข้อความส่วนตัว" }).success).toBe(false);
    expect(progress.safeParse({ ...emptyTrip, wish: 1, note: "ข้อความส่วนตัว" }).success).toBe(false);
    expect(progress.safeParse({ ...emptyTrip, tickets: ["WANG","WANG"] }).success).toBe(false);
  });
});
