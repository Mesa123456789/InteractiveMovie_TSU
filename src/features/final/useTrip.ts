import { useEffect, useRef, useState } from "react";
import { progress, readTrip, type Trip } from "./progress";

export function useTrip(playerId: string) {
  const [trip, set] = useState<Trip>();
  const [offline, warn] = useState(false);
  // Latest trip outside React's render cycle, so two quick taps cannot both build on the same revision.
  const latestTrip = useRef<Trip>(undefined);
  useEffect(() => {
    latestTrip.current = trip;
  }, [trip]);
  useEffect(() => {
    let active = true;

    async function restore() {
      const local = readTrip(playerId);
      let latest = local;
      try {
        const response = await fetch("/api/final-flow", { signal: AbortSignal.timeout(5000) });
        const body = await response.json();
        if (!response.ok || body.playerId !== playerId) throw Error();
        const remote = progress.nullable().parse(body.trip);
        if (!active) return;
        if (remote && remote.revision >= readTrip(playerId).revision) {
          latest = remote;
          localStorage.setItem("muay-final:" + playerId, JSON.stringify(remote));
        } else if (local.revision && local.revision === readTrip(playerId).revision) await save(playerId, local);
        if (active) warn(false);
      } catch {
        if (active) warn(true);
      }
      if (active) set((current) => (current && current.revision > latest.revision ? current : latest));
    }
    void restore();
    window.addEventListener("online", restore);
    return () => {
      active = false;
      window.removeEventListener("online", restore);
    };
  }, [playerId]);
  function update(patch: Partial<Trip>) {
    const current = latestTrip.current;
    if (!current) return;
    const next = { ...current, ...patch, revision: current.revision + 1 };
    latestTrip.current = next;
    set(next);
    try {
      localStorage.setItem("muay-final:" + playerId, JSON.stringify(next));
    } catch {
      warn(true);
    }
    void save(playerId, next)
      .then(() => warn(false))
      .catch(() => warn(true));
  }
  return { trip, update, offline };
}

async function save(playerId: string, trip: Trip) {
  const response = await fetch("/api/final-flow", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId, trip }),
    keepalive: true,
  });
  if (!response.ok && response.status !== 409) throw Error();
}
