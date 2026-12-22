import type { Trip } from "./progress";

/**
 * Reader for "wrap-2" research records (played before final-2026.12.22). The current game is "wrap-3" (Wrap.tsx) and
 * no longer asks for amount, placement, fold type or seal type, so these definitions stay here unchanged and only
 * describe records whose actions look like "amount-1" or "seal-2". wrap-3 actions all start with "w3-".
 */
type Key = "amount" | "place" | "fold" | "pleat" | "seal";

/** Latest choice per key, read from WRAP1–4 telemetry (replays append; the last one wins). */
export function wrapChoices(trip: Trip) {
  const out: Partial<Record<Key, number>> = {};
  for (const screen of ["WRAP1", "WRAP2", "WRAP3", "WRAP4"] as const)
    for (const a of trip.telemetry?.[screen]?.actions ?? []) {
      const [key, value] = a.split("-");
      if (["amount", "place", "fold", "pleat", "seal"].includes(key) && value !== undefined) out[key as Key] = +value;
    }
  return out;
}

export function wrapOutcome(c: Partial<Record<Key, number>>) {
  if (c.seal === 2) return "open_edge";
  if (c.amount === 2 && c.place === 1) return "too_full";
  if (c.amount === 2) return "plump";
  if (c.amount === 0) return "light";
  return "sealed";
}
