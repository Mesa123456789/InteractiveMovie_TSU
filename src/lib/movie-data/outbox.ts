import { contentVersion, movieEventContract, type EventInput, type MovieEvent, type PlaySession } from "./contracts";
import type { ResponseVersions } from "./registry";
import { bufferResearchResponse } from "@/lib/research/client";

type Entry = { event: MovieEvent; queuedAt: number; rejected?: boolean };
export type DeliveryState = "idle" | "pending" | "saved" | "failed";
const volatile = new Map<string, Entry>();
const delivered = new Set<string>();
const listeners = new Set<() => void>();
const prefix = (player: string) => `muay-response-outbox:${player}:`;

export function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function openPlaySession(mode: PlaySession["mode"], entryId: string): PlaySession {
  return { id: uuid(), mode, entryId, contentVersion, startedAt: new Date().toISOString() };
}

function write(key: string, entry: Entry) {
  try {
    localStorage.setItem(key, JSON.stringify(entry));
    volatile.delete(key);
  } catch {
    volatile.set(key, entry);
  }
}

export function queueMovieEvent(player: string, session: PlaySession, data: EventInput) {
  const occurredAt = new Date(Math.max(Date.now(), Date.parse(session.startedAt))).toISOString();
  const event = { ...data, session, clientEventId: uuid(), occurredAt };
  const entry = { event, queuedAt: performance.timeOrigin + performance.now() };
  write(prefix(player) + event.clientEventId, entry);
  listeners.forEach((wake) => wake());
}

export function recordMovieResponse<K extends keyof ResponseVersions, V extends keyof ResponseVersions[K] & number>(
  player: string, session: PlaySession, interactionId: K, sceneId: string, responseSchemaVersion: V, responseData: ResponseVersions[K][V] & Record<string, unknown>,
) {
  bufferResearchResponse(player, { kind: "response", interactionId, sceneId, responseSchemaVersion, responseData, session,
    clientEventId: uuid(), occurredAt: new Date(Math.max(Date.now(), Date.parse(session.startedAt))).toISOString() });
}

function entries(player: string) {
  const owned = prefix(player);
  const items = new Map<string, Entry>();
  let unreadable = false;
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(owned) || delivered.has(key)) continue;
      try {
        const raw = JSON.parse(localStorage.getItem(key) ?? "null") as Entry | null;
        if (!raw) continue;
        const event = movieEventContract.safeParse(raw.event);
        if (!event.success || !Number.isFinite(raw.queuedAt)) unreadable = true;
        else if (event.data.kind !== "response") items.set(key, { ...raw, event: event.data });
      } catch {
        unreadable = true;
      }
    }
  } catch {
    unreadable = true;
  }
  for (const [key, entry] of volatile) if (key.startsWith(owned)) items.set(key, entry);
  return { items: [...items].sort((a, b) => a[1].queuedAt - b[1].queuedAt), unreadable };
}

function remove(key: string) {
  volatile.delete(key);
  try {
    localStorage.removeItem(key);
  } catch {
    delivered.add(key);
  }
}

export function deliverMovieEvents(player: string, status: (state: DeliveryState) => void) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let delay = 1000;
  let saved = false;

  function wake() {
    if (running || controller.signal.aborted) return;
    clearTimeout(timer);
    timer = setTimeout(flush, 0);
  }

  async function flush() {
    if (controller.signal.aborted || running) return;
    running = true;
    let retry = false;
    try {
      for (;;) {
        if (controller.signal.aborted) return;
        const { items, unreadable } = entries(player);
        const next = items.find(([, entry]) => !entry.rejected);
        if (!next) {
          status(unreadable || items.length ? "failed" : saved ? "saved" : "idle");
          return;
        }

        const [key, entry] = next;
        status("pending");
        const result = await fetch("/api/movie-events", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ playerId: player, event: entry.event }), signal: controller.signal });
        if (result.ok) {
          remove(key);
          delay = 1000;
          saved = true;
        } else if ([400, 403, 415, 422].includes(result.status)) {
          write(key, { ...entry, rejected: true });
        } else {
          retry = true;
          return;
        }
      }
    } catch {
      retry = true;
    } finally {
      running = false;
      if (retry && !controller.signal.aborted) {
        status("failed");
        timer = setTimeout(flush, delay);
        delay = Math.min(delay * 2, 30_000);
      }
    }
  }

  function retry() {
    for (const [key, entry] of entries(player).items) {
      if (entry.rejected) write(key, { ...entry, rejected: false });
    }
    delay = 1000;
    wake();
  }

  function storageChanged(event: StorageEvent) {
    if (event.key?.startsWith(prefix(player))) wake();
  }

  listeners.add(wake);
  window.addEventListener("online", wake);
  window.addEventListener("storage", storageChanged);
  wake();
  return {
    retry,
    stop() {
      controller.abort();
      clearTimeout(timer);
      listeners.delete(wake);
      window.removeEventListener("online", wake);
      window.removeEventListener("storage", storageChanged);
    },
  };
}
