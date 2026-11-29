import { describe, expect, it } from "vitest";
import { extendWatchedSpan } from "@/lib/research/watched";

describe("watched spans", () => {
  it("merges contiguous samples and excludes seeks, backward replays, and stalls", () => {
    const first = extendWatchedSpan(null, 0, 100, 100, 20_000);
    expect(extendWatchedSpan(first, 100, 220, 120, 20_000)).toMatchObject({ from_ms: 0, to_ms: 220, duration_ms: 220 });
    expect(extendWatchedSpan(first, 100, 10_000, 70, 20_000)).toBeNull();
    expect(extendWatchedSpan(first, 100, 40, 70, 20_000)).toBeNull();
    expect(extendWatchedSpan(first, 100, 130, 1900, 20_000)).toBeNull();
  });
});
