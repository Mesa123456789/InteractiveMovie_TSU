import { useEffect, useMemo } from "react";
import type { ScreenTelemetry, Trip } from "./progress";

/**
 * Bump when a change alters what the player sees in an assessed screen (questions, options, translations shown,
 * order, scoring). Every screen record stores the version it was answered under, so exports can split versions.
 * final-2026.12.17: first deployed final flow. final-2026.12.18: Thai give-away translations removed, word cards
 * shuffled, new dumpling wrap game. final-2026.12.22: tutorials T01–T04, wrap-3 (same decisions as wrap-2, then done by hand), quantity pictures on D1.
 * final-2026.12.22b: every screen laid out as the Figma Play Flow; knowledge screens on one page; REVIEW shows only the right answer.
 */
export const finalContentVersion = "final-2026.12.22b";
export const minigameVersions: Partial<Record<Trip["screen"], string>> = {
  WRAP1: "wrap-3", WRAP2: "wrap-3", WRAP3: "wrap-3", WRAP4: "wrap-3", WRAP5: "wrap-3",
  L01: "sentence-2", L02: "sentence-2", L03: "sentence-2", L04: "sentence-2", L05: "sentence-2",
};

const idleCap = 60_000;
/** Keeps the saved snapshot well below the 24 KB limit of /api/final-flow and final_flow_progress. */
const snapshotBudget = 20_000;

type Phase = NonNullable<ScreenTelemetry["after"]>;
type Draft = { before: Phase; after?: Phase; feedbackViews: number; actions: string[]; outcome?: string };

const add = (a = 0, b = 0) => a + b || undefined;
function mergePhase(a: Phase | undefined, b: Phase | undefined): Phase | undefined {
  if (!a) return b;
  if (!b) return a;
  const audio = { ...a.audio };
  for (const [k, v] of Object.entries(b.audio ?? {})) audio[k] = (audio[k] ?? 0) + v;
  const audioKeys = Object.keys(audio).slice(0, 24);
  return {
    activeMs: add(a.activeMs, b.activeMs),
    audio: audioKeys.length ? Object.fromEntries(audioKeys.map((k) => [k, audio[k]])) : undefined,
    picks: [...(a.picks ?? []), ...(b.picks ?? [])].slice(0, 40),
    changes: add(a.changes, b.changes),
    submissions: [...(a.submissions ?? []), ...(b.submissions ?? [])].slice(0, 12),
  };
}
function clean<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length))) as T;
}

/**
 * Collects meaningful actions on the current screen in memory (no save per tap) and folds them into the next
 * trip update. Use one per mounted screen:
 *
 *   const tm = useScreenTelemetry(trip.screen);
 *   onClick={() => { speak(text); tm.audio("w3"); }}
 *   update(tm.withTelemetry(trip, patch));
 *
 * Taps that happen right before a refresh without a following update are lost; that screen then simply has no
 * record (missing), never a zero.
 */
export function useScreenTelemetry(screen: Trip["screen"]) {
  const recorder = useMemo(() => createScreenRecorder(screen), [screen]);
  useEffect(() => {
    recorder.start(document.visibilityState === "visible");
    const visibility = () => recorder.visible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [recorder]);
  return recorder;
}

export type ScreenRecorder = ReturnType<typeof createScreenRecorder>;

/** Framework-free core of useScreenTelemetry. `now` is injectable for tests. */
export function createScreenRecorder(screen: Trip["screen"], now: () => number = () => performance.now()) {
  const draft = { current: { before: {}, feedbackViews: 0, actions: [] } as Draft };
  const clock = { current: { last: null as number | null, visible: true } };

  function current() {
    const d = draft.current;
    return d.after ?? d.before;
  }
  /** Adds active time since the last action: visible tab only, idle gaps capped at 60 s. */
  function tick() {
    const at = now();
    const c = clock.current;
    if (c.visible && c.last !== null) {
      const phase = current();
      phase.activeMs = (phase.activeMs ?? 0) + Math.round(Math.min(at - c.last, idleCap));
    }
    c.last = at;
  }

  return {
    screen,
    start(visible: boolean) {
      clock.current = { last: now(), visible };
    },
    visible(visible: boolean) {
      tick();
      clock.current.visible = visible;
    },
    /** A Chinese word, option, card fragment or sentence was played. key: stable item id such as "w3" or "opt1". */
    audio(key: string) {
      tick();
      const phase = current();
      phase.audio = { ...phase.audio, [key]: (phase.audio?.[key] ?? 0) + 1 };
    },
    /** A word card / option was picked, in order. */
    pick(index: number) {
      tick();
      const phase = current();
      phase.picks = [...(phase.picks ?? []), index].slice(0, 40);
    },
    /** A selection was removed or replaced before submitting. */
    change() {
      tick();
      const phase = current();
      phase.changes = (phase.changes ?? 0) + 1;
    },
    /** An answer was submitted (first answer = before.submissions[0], final = last entry overall). */
    submit(answer: readonly number[]) {
      tick();
      const phase = current();
      phase.submissions = [...(phase.submissions ?? []), [...answer]].slice(0, 12);
    },
    /** Feedback (result, explanation or hint) became visible. Everything after this counts as "after". */
    feedback() {
      tick();
      draft.current.feedbackViews += 1;
      draft.current.after ??= {};
    },
    /** A step of a mini-game such as the dumpling wrap, e.g. "fill_more", "fold_half", "pinch_edge". */
    action(id: string) {
      tick();
      draft.current.actions = [...draft.current.actions, id].slice(0, 60);
    },
    /** Final outcome of a mini-game, e.g. "sealed", "too_full", "open_edge". */
    outcome(id: string) {
      draft.current.outcome = id;
    },
    /** Returns the patch with this screen's record merged in, and starts a fresh draft. */
    withTelemetry(trip: Trip, patch: Partial<Trip> = {}): Partial<Trip> {
      tick();
      const d = draft.current;
      draft.current = { before: {}, feedbackViews: 0, actions: [] };
      const prior = trip.telemetry?.[screen];
      const seenFeedback = prior?.after !== undefined;
      const record: ScreenTelemetry = clean({
        contentVersion: prior?.contentVersion ?? finalContentVersion,
        minigameVersion: prior?.minigameVersion ?? minigameVersions[screen],
        visits: (prior?.visits ?? 0) + 1,
        // Once feedback was seen on an earlier visit, everything on later visits is post-feedback behaviour.
        before: clean((seenFeedback ? prior.before : mergePhase(prior?.before, d.before)) ?? {}),
        after: seenFeedback ? clean(mergePhase(mergePhase(prior.after, d.before), d.after) ?? {})
          : d.after ? clean(d.after) : undefined,
        feedbackViews: add(prior?.feedbackViews, d.feedbackViews),
        actions: [...(prior?.actions ?? []), ...d.actions].slice(0, 60),
        outcome: d.outcome ?? prior?.outcome,
      });
      const telemetry = { ...trip.telemetry, [screen]: record };
      const next = { ...trip, ...patch, telemetry };
      // Never let research detail push progress over the save limit: drop per-item audio maps first.
      if (JSON.stringify(next).length > snapshotBudget) {
        for (const entry of Object.values(telemetry)) {
          if (!entry) continue;
          delete entry.before.audio;
          if (entry.after) delete entry.after.audio;
        }
      }
      return {
        ...patch,
        telemetry,
        ...(trip.revision === 0 && !trip.contentVersion ? { contentVersion: finalContentVersion } : {}),
      };
    },
  };
}
