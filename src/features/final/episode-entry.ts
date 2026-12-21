import type { CheckpointId, EpisodeId, MainProgress } from "@/types/movie";
import { screens } from "./content";
import { episodeStatuses, finalEpisodeMilestones, finalFlowEpisodes } from "./episodes";
import type { Trip } from "./progress";

type Screen = Trip["screen"];
const at = (screen: Screen) => screens.indexOf(screen);

/**
 * One player for every entry point (home hero, episode cards, journey page, resume).
 * The journey ("final flow") is the only player; an episode card either resumes the saved
 * journey or replays that episode inside the same player without touching the saved progress.
 */
export type Entry =
  | { mode: "live" }
  | { mode: "replay"; episode: EpisodeId; from: Screen; /** Replay ends once the player moves past this screen. */ until: Screen };

/** Where each episode's replay starts. Episode ranges follow finalEpisodeMilestones (episodes.ts). */
export function episodeStart(episode: EpisodeId, trip: Trip): Screen {
  switch (episode) {
    case 1:
    case 2:
      return "P1";
    case 3:
      return trip.breakfast ?? "P1A";
    case 4:
      return "P2_CONT";
    case 5:
      return trip.tickets[0] === "SUMMER" ? "SUMMER_PRE" : "WANG_PRE";
    case 6:
      return trip.tickets[1] === "TSINGHUA" ? "TSINGHUA_PRE" : "NANLUO_PRE";
  }
}

/** EP1 and EP2 share the film screen P1 (s1+s1b, then s2): EP1's replay stops when that film ends. */
export function episodeEnd(episode: EpisodeId): Screen {
  return episode === 1 ? "P1" : finalEpisodeMilestones[episode];
}

/** Journey-page replay points, mapped to the journey screen where the same moment happens. */
export const checkpointScreens: Record<CheckpointId, Screen> = {
  c1: "C1",
  g1: "D1",
  g2: "E1",
  c2: "C2",
  c3: "C3",
  g3: "L04",
};

/** Episode a journey screen belongs to (by the milestones in episodes.ts). */
export function episodeOf(screen: Screen): EpisodeId {
  const index = at(screen);
  const found = ([2, 3, 4, 5, 6] as const).find((id) => index <= at(finalEpisodeMilestones[id]));
  return found ?? 6;
}

export const isPast = (trip: Trip, screen: Screen) => at(trip.screen) > at(screen);

export type EntryRequest = { episode?: EpisodeId; checkpoint?: CheckpointId };

/**
 * Decide how the player opens. Locked requests and the episode the player is in now resume the saved
 * journey; anything already reached (or unlocked by the older movie progress) replays in the same player.
 */
export function resolveEntry(
  request: EntryRequest,
  trip: Trip,
  main: MainProgress,
  legacyUnlocked: Partial<Record<CheckpointId, unknown>>,
): Entry {
  // The pre-test comes first: before episode 1 starts every entry resumes the journey.
  if (at(trip.screen) < at("P1") && !trip.completed) return { mode: "live" };
  if (request.checkpoint) {
    const from = checkpointScreens[request.checkpoint];
    const reached = trip.completed || isPast(trip, from) || !!legacyUnlocked[request.checkpoint];
    if (!reached) return { mode: "live" };
    const episode = episodeOf(from);
    return { mode: "replay", episode, from, until: episodeEnd(episode) };
  }
  const episode = request.episode;
  if (!episode) return { mode: "live" };
  const status = episodeStatuses(main, trip).status(episode);
  if (status === "locked") return { mode: "live" };
  if (finalFlowEpisodes(trip).current === episode) return { mode: "live" };
  return { mode: "replay", episode, from: episodeStart(episode, trip), until: episodeEnd(episode) };
}

/** Episodes newly finished by moving from one screen to another (used for the completion reward). */
export function finishedBetween(before: Trip, after: Trip): EpisodeId[] {
  const done = new Set(finalFlowEpisodes(before).completed);
  return finalFlowEpisodes(after).completed.filter((id) => !done.has(id));
}
