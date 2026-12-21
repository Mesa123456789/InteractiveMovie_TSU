import { describe, expect, it } from "vitest";
import { episodeEnd, episodeOf, finishedBetween, resolveEntry } from "@/features/final/episode-entry";
import { emptyTrip, type Trip } from "@/features/final/progress";
import { freshProgress } from "@/engine/narrative-engine";

const pre = Array.from({ length: 10 }, () => 0);
const trip = (patch: Partial<Trip>): Trip => ({ ...emptyTrip, revision: 1, pre, ...patch });
const main = freshProgress();

describe("one player for every entry point", () => {
  it("resumes the saved journey before the pre-test is done, whatever card was pressed", () => {
    expect(resolveEntry({ episode: 1 }, { ...emptyTrip, revision: 1 }, main, {})).toEqual({ mode: "live" });
    expect(resolveEntry({ checkpoint: "c1" }, { ...emptyTrip, revision: 1 }, main, { c1: "s1" })).toEqual({ mode: "live" });
  });

  it("resumes the episode the player is in now, and refuses locked episodes", () => {
    const temple = trip({ screen: "E1", breakfast: "P1A" });
    expect(resolveEntry({ episode: 3 }, temple, main, {})).toEqual({ mode: "live" });
    expect(resolveEntry({ episode: 5 }, temple, main, {})).toEqual({ mode: "live" });
  });

  it("replays finished episodes from their own start, ending at their own milestone", () => {
    const later = trip({ screen: "NANLUO_PRE", breakfast: "P1B", wish: 1, tickets: ["SUMMER"] });
    expect(resolveEntry({ episode: 1 }, later, main, {})).toEqual({ mode: "replay", episode: 1, from: "P1", until: "P1" });
    expect(resolveEntry({ episode: 2 }, later, main, {})).toEqual({ mode: "replay", episode: 2, from: "P1", until: "C1" });
    expect(resolveEntry({ episode: 3 }, later, main, {})).toEqual({ mode: "replay", episode: 3, from: "P1B", until: "E5" });
    expect(resolveEntry({ episode: 5 }, later, main, {})).toEqual({ mode: "replay", episode: 5, from: "SUMMER_PRE", until: "C3" });
  });

  it("maps journey replay points onto the same player", () => {
    const done = trip({ screen: "X2", post: pre, completed: "2026-12-18", wish: 1, tickets: ["WANG", "NANLUO", "SHICHAHAI"] });
    expect(resolveEntry({ checkpoint: "c2" }, done, main, {})).toEqual({ mode: "replay", episode: 4, from: "C2", until: "C2" });
    expect(episodeOf("L04")).toBe(6);
    expect(episodeEnd(6)).toBe("P4");
  });

  it("reports the episodes a single move finishes (for the reward screen)", () => {
    expect(finishedBetween(trip({ screen: "C1" }), trip({ screen: "P1A" }))).toEqual([1, 2]);
    expect(finishedBetween(trip({ screen: "C2" }), trip({ screen: "WANG_PRE" }))).toEqual([4]);
    expect(finishedBetween(trip({ screen: "D1" }), trip({ screen: "K_LANG" }))).toEqual([]);
  });
});
