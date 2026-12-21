import { describe, expect, it } from "vitest";
import { episodeStatuses, finalFlowEpisodes } from "@/features/final/episodes";
import { emptyTrip, progress, type Trip } from "@/features/final/progress";
import { advance, enter, freshProgress } from "@/engine/narrative-engine";

const trip = (patch: Partial<Trip>): Trip => ({ ...emptyTrip, revision: 1, ...patch });
const pre = Array.from({ length: 10 }, () => 0);
const post = Array.from({ length: 10 }, () => 0);

describe("episode progress", () => {
  it("only opens episode 1 for a new player", () => {
    const view = episodeStatuses(freshProgress(), undefined);
    expect(view.list.map((e) => e.status)).toEqual(["available", "locked", "locked", "locked", "locked", "locked"]);
  });

  it("marks every episode completed once the final flow is finished (the reported bug)", () => {
    // Shape of the real row in final_flow_progress: screen X2, completed date set.
    const finished = trip({ screen: "X2", pre, post, completed: "2026-12-17", wish: 1 });
    expect(progress.safeParse(finished).success).toBe(true);
    const view = episodeStatuses(freshProgress(), finished);
    expect(view.completed).toEqual([1, 2, 3, 4, 5, 6]);
    expect(view.list.every((e) => e.status === "completed")).toBe(true);
  });

  it("follows the saved screen position mid-way, with the next episode in progress", () => {
    const temple = trip({ screen: "E1", pre, breakfast: "P1A" });
    expect(finalFlowEpisodes(temple)).toEqual({ completed: [1, 2], current: 3 });
    const route = trip({ screen: "SUMMER_K", pre, breakfast: "P1A", wish: 1 });
    expect(finalFlowEpisodes(route)).toEqual({ completed: [1, 2, 3, 4], current: 5 });
    const view = episodeStatuses(freshProgress(), route);
    expect(view.list.map((e) => e.status)).toEqual(["completed", "completed", "completed", "completed", "in_progress", "locked"]);
  });

  it("does not count the pre-test as playing an episode", () => {
    expect(finalFlowEpisodes(trip({ screen: "PRE3", pre: [0, 1] }))).toEqual({ completed: [], current: null });
    expect(finalFlowEpisodes(trip({ screen: "P1", pre }))).toEqual({ completed: [], current: 1 });
  });

  it("keeps legacy movie progress working on its own", () => {
    let main = enter(freshProgress(), "s1");
    main = advance(main, { type: "finish" });
    main = advance(main, { type: "choose", id: "c1", option: 0 });
    const view = episodeStatuses(main, undefined);
    expect(view.status(1)).toBe("completed");
    expect(view.status(2)).toBe("in_progress");
    expect(view.status(3)).toBe("locked");
  });

  it("only accepts a completion time that matches the completion date", () => {
    const base = { screen: "X2" as const, pre, post, wish: 1, revision: 5 };
    expect(progress.safeParse({ ...emptyTrip, ...base, completed: "2026-12-17", completedAt: "2026-12-17T09:30:00.000Z" }).success).toBe(true);
    expect(progress.safeParse({ ...emptyTrip, ...base, completed: "2026-12-17", completedAt: "2026-12-18T00:00:00.000Z" }).success).toBe(false);
  });
});
