import type { z } from "zod";
import type { MovieEvent, PlaySession } from "@/lib/movie-data/contracts";
import type { researchEvent } from "./contracts";

type ResearchEvent = z.infer<typeof researchEvent>;
type Eligibility = { playerId: string; eligible: boolean; startedAt: string | null; completedAt: string | null; contentVersion: string | null };
type Response = Extract<MovieEvent, { kind: "response" }>;
let eligibility: Eligibility | null = null;
let responses: Response[] = [];
let events: { session: PlaySession; event: ResearchEvent }[] = [];
const browserVisits = new Set<string>();

export function canRecordResearch(player: string | null, session: PlaySession | null): session is PlaySession {
  return !!(player && session && eligibility?.eligible && eligibility.playerId === player && eligibility.startedAt
    && Date.parse(session.startedAt) >= Date.parse(eligibility.startedAt) && session.contentVersion === eligibility.contentVersion
    && (session.mode !== "main" || !eligibility.completedAt || Date.parse(session.startedAt) <= Date.parse(eligibility.completedAt)));
}

export function bufferResearchResponse(player: string, event: Response) {
  if (canRecordResearch(player, event.session) && event.session.mode === "main" && responses.length < 128) responses.push(event);
}

export function bufferResearchEvent(player: string | null, session: PlaySession | null, event: Omit<ResearchEvent, "id">) {
  if (!player || !canRecordResearch(player, session) || events.length >= 256) return;
  if (!browserVisits.has(player) && events.length < 255) {
    browserVisits.add(player);
    events.push({ session, event: { id: crypto.randomUUID(), kind: "visit", target_id: "movie", data: {} } });
  }
  events.push({ session, event: { ...event, id: crypto.randomUUID() } });
}

export function connectResearch(player: string) {
  const controller = new AbortController();
  const { signal } = controller;
  let busy = false;
  function clear() { eligibility = null; responses = []; events = []; }
  clear();

  function post(url: string, body: unknown, leaving = false) {
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      keepalive: leaving, signal: leaving ? undefined : signal });
  }

  async function flush() {
    if (busy || signal.aborted) return;
    busy = true;
    try {
      const response = await fetch("/api/research", { signal, cache: "no-store" });
      if (!response.ok) { clear(); return; }
      const state = await response.json() as Eligibility;
      if (signal.aborted) return;
      if (state.playerId !== player || !state.eligible) { clear(); return; }
      eligibility = state;
      const answers = responses.slice(0, 8);
      for (const event of answers) {
        if (!canRecordResearch(player, event.session)) continue;
        const sent = await post("/api/movie-events", { playerId: player, event });
        if (signal.aborted) return;
        if (sent.status === 401 || sent.status === 403) { clear(); return; }
        if (sent.ok || sent.status === 422) responses = responses.filter((item) => item !== event);
        else break;
      }
      const selected = events[0]?.session;
      if (!selected || !canRecordResearch(player, selected)) return;
      const batch = events.filter(({ session }) => session.id === selected.id).slice(0, 32);
      const sent = await post("/api/research", { action: "events", playerId: player, session: selected.id, items: batch.map(({ event }) => event) });
      if (signal.aborted) return;
      if (sent.status === 401) { clear(); return; }
      if (sent.ok || sent.status === 422) {
        const ids = new Set(batch.map(({ event }) => event.id));
        events = events.filter(({ event }) => !ids.has(event.id));
      }
    } catch {
      // Stop taking new events while eligibility cannot be refreshed. Existing in-memory events are rechecked before retrying.
      if (!signal.aborted) eligibility = null;
    } finally { busy = false; }
  }

  const timer = window.setInterval(() => { void flush(); }, 10_000);
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("muay-research-choice") : null;
  if (channel) channel.onmessage = () => { clear(); void flush(); };
  function wake() { void flush(); }
  function sendBeforeLeaving() {
    if (!eligibility?.eligible) return;
    const selected = events[0]?.session;
    if (selected && canRecordResearch(player, selected)) {
      const batch = events.filter(({ session }) => session.id === selected.id).slice(0, 16).map(({ event }) => event);
      void post("/api/research", { action: "events", playerId: player, session: selected.id, items: batch }, true).catch(() => {});
    }
    for (const event of responses.slice(0, 4)) if (canRecordResearch(player, event.session)) {
      void post("/api/movie-events", { playerId: player, event }, true).catch(() => {});
    }
  }
  window.addEventListener("focus", wake);
  window.addEventListener("online", wake);
  window.addEventListener("pagehide", sendBeforeLeaving);
  wake();
  return () => {
    sendBeforeLeaving();
    controller.abort();
    clear();
    clearInterval(timer);
    channel?.close();
    window.removeEventListener("focus", wake);
    window.removeEventListener("online", wake);
    window.removeEventListener("pagehide", sendBeforeLeaving);
  };
}
