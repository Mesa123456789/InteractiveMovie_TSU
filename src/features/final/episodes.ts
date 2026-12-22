import { episodes } from "@/data/episodes";
import type { EpisodeId, MainProgress } from "@/types/movie";
import { screens } from "./content";
import type { Trip } from "./progress";

/**
 * Episode status shown on the home rail. Derived, never stored: the database rows
 * (final_flow_progress.snapshot and the legacy gameplay_resume snapshot) stay the source of truth.
 */
export type EpisodeStatus = "locked" | "available" | "in_progress" | "completed";

type Screen = Trip["screen"];
const at = (screen: Screen) => screens.indexOf(screen);

/**
 * Final-flow milestone that finishes each home episode. An episode counts as completed only once the
 * player has moved past the screen below, so the evidence is the saved screen position itself.
 * Mapping follows the matching checkpoint of the legacy story (see docs/PROGRESS_SYSTEM.md):
 * EP1-2 end at the breakfast choice (legacy c1 / g1 ↔ C1), EP3 at the temple wish (g2 ↔ E5),
 * EP4 at "where next after the temple" (c2 ↔ C2), EP5 at the second route choice (c3 ↔ C3),
 * EP6 at the ending credits (ending ↔ P4).
 */
export const finalEpisodeMilestones: Record<EpisodeId, Screen> = {
  1: "C1",
  2: "C1",
  3: "E5",
  4: "C2",
  5: "C3",
  6: "P4",
};
/** The first story screen after the pre-test ("เริ่มตอน 1" on S6 leads here). */
const storyStart: Screen = "P1";

export function finalFlowEpisodes(trip: Trip | undefined) {
  const completed: EpisodeId[] = [];
  if (!trip) return { completed, current: null as EpisodeId | null };
  const position = at(trip.screen);
  for (const { id } of episodes) {
    if (trip.completed || position > at(finalEpisodeMilestones[id])) completed.push(id);
  }
  const current = !trip.completed && position >= at(storyStart)
    ? episodes.find(({ id }) => !completed.includes(id))?.id ?? null
    : null;
  return { completed, current };
}

/** How far the saved screen is inside an episode of the journey, 0–1; undefined when the journey is not in that episode. */
export function episodeProgress(trip: Trip | undefined, id: EpisodeId) {
  if (!trip || finalFlowEpisodes(trip).current !== id) return undefined;
  const end = at(finalEpisodeMilestones[id]);
  const start = Math.max(at(storyStart), ...episodes.filter((ep) => ep.id < id).map((ep) => at(finalEpisodeMilestones[ep.id]) + 1));
  return Math.min(1, Math.max(0, (at(trip.screen) - start) / Math.max(1, end - start + 1)));
}

export type EpisodeView = { id: EpisodeId; status: EpisodeStatus };

/** Merges the legacy movie progress with the final-flow progress. Either source can unlock an episode. */
export function episodeStatuses(main: MainProgress, trip: Trip | undefined) {
  const final = finalFlowEpisodes(trip);
  const completed = new Set<EpisodeId>([...main.completed, ...final.completed]);
  const legacyActive = main.started && !main.done ? main.episode : null;
  const unlocked = new Set<EpisodeId>([1, ...main.unlocked, ...completed]);
  for (const { id } of episodes) if (completed.has((id - 1) as EpisodeId)) unlocked.add(id);
  if (final.current) unlocked.add(final.current);
  const list: EpisodeView[] = episodes.map(({ id }) => ({
    id,
    status: completed.has(id) ? "completed"
      : id === legacyActive || id === final.current ? "in_progress"
      : unlocked.has(id) ? "available" : "locked",
  }));
  return {
    list,
    unlocked: [...unlocked].sort((a, b) => a - b),
    completed: [...completed].sort((a, b) => a - b),
    status: (id: EpisodeId) => list[id - 1].status,
  };
}
