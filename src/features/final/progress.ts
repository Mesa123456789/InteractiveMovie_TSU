import { z } from "zod";
import { screens } from "./content";

export const missions = ["L01", "L02", "L03", "V01", "V02", "L04", "F01", "F02", "F03", "L05"] as const;
const answers = z.array(z.int().min(0).max(3)).max(10);
const selection = z.array(z.int().min(0).max(8)).max(9);

// Behaviour per screen, written only when the player leaves or submits a screen (see telemetry.ts).
// Counts and orders are what the player did. Nothing here is a score, and a missing key means "not measured".
const count = z.int().min(0).max(9999);
const itemKey = z.string().regex(/^[A-Za-z0-9_.-]{1,32}$/);
const answer = z.array(z.int().min(0).max(31)).max(12);
const phase = z.strictObject({
  activeMs: z.int().min(0).max(86_400_000).optional(),
  audio: z.record(itemKey, count).refine((m) => Object.keys(m).length <= 24).optional(),
  picks: z.array(z.int().min(0).max(31)).max(40).optional(),
  changes: count.optional(),
  submissions: z.array(answer).max(12).optional(),
});
export const screenTelemetry = z.strictObject({
  contentVersion: itemKey,
  minigameVersion: itemKey.optional(),
  visits: count,
  // "before" ends the moment the first feedback (correct, wrong or hint) is shown for this screen.
  before: phase,
  after: phase.optional(),
  feedbackViews: count.optional(),
  actions: z.array(itemKey).max(60).optional(),
  outcome: itemKey.optional(),
});
export type ScreenTelemetry = z.infer<typeof screenTelemetry>;
export const progress = z
  .strictObject({
    // S1 and S2 are routes. D3 is inline feedback on the current mission.
    screen: z.enum(screens).refine((id) => !["S1", "S2", "D3"].includes(id)),
    revision: z.int().min(0).max(2147483647),
    pre: answers,
    post: answers,
    results: z.partialRecord(
      z.enum(missions),
      z.strictObject({
        firstAttempt: selection.optional(),
        attempts: z.int().min(0),
        hintUsed: z.boolean(),
        passed: z.boolean(),
      }),
    ),
    title: z.int().min(0).max(2).optional(),
    breakfast: z.enum(["P1A", "P1B"]).optional(),
    quantity: z.int().min(1).max(3).optional(),
    wish: z.int().min(0).max(5).optional(),
    tickets: z.array(z.enum(["WANG", "SUMMER", "NANLUO", "TSINGHUA", "SHICHAHAI"])).max(3),
    filling: selection,
    completed: z.iso.date().optional(),
    // Exact UTC time the post-test was submitted. Older snapshots only have the date above.
    completedAt: z.iso.datetime().optional(),
    // Content version the trip was started with. Older trips have none (= "final-2026.12.17").
    contentVersion: itemKey.optional(),
    telemetry: z.partialRecord(z.enum(screens), screenTelemetry).optional(),
  })
  .refine((trip) => {
    const index = screens.indexOf(trip.screen);
    const count = (start: TripScreen) => Math.min(10, Math.max(0, index - screens.indexOf(start)));
    return (
      trip.pre.length === count("PRE1") &&
      trip.post.length === count("POST1") &&
      new Set(trip.tickets).size === trip.tickets.length &&
      (trip.screen !== "E2" || (trip.wish !== undefined && trip.wish < 5)) &&
      (trip.completedAt === undefined || trip.completedAt.slice(0, 10) === trip.completed)
    );
  });
type TripScreen = (typeof screens)[number];
export type Trip = z.infer<typeof progress>;
export const emptyTrip: Trip = {
  screen: "S3",
  revision: 0,
  pre: [],
  post: [],
  results: {},
  tickets: [],
  filling: [],
};
export function readTrip(player: string) {
  try {
    return progress.parse(JSON.parse(localStorage.getItem("muay-final:" + player) || "null"));
  } catch {
    return emptyTrip;
  }
}
