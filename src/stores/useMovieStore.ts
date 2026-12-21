import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { z } from "zod";
import { checkpoints, checkpointIds } from "@/data/checkpoints";
import { choices } from "@/data/choices";
import { episodes } from "@/data/episodes";
import { foodById, foodCategories } from "@/data/foods";
import { prayers } from "@/data/prayers";
import { wordById } from "@/data/sentences";
import { nodes } from "@/data/scenes";
import { checkSentence, placeWord, revealPrayer, taste } from "@/engine/minigames";
import { advance, enter, freshProgress, type StoryEvent } from "@/engine/narrative-engine";
import { lastShot } from "@/engine/scene-resolver";
import { breakfastTargets, contentVersion, playSessionContract, type PlaySession } from "@/lib/movie-data/contracts";
import type { ResponseVersions } from "@/lib/movie-data/registry";
import { openPlaySession, queueMovieEvent, recordMovieResponse } from "@/lib/movie-data/outbox";
import { bufferResearchEvent, canRecordResearch } from "@/lib/research/client";
import type { eventKinds } from "@/lib/research/contracts";
import type { CheckpointId, EpisodeId, MainProgress, NodeId, SequenceId, Subtitle } from "@/types/movie";

type Replay = { key: string; progress: MainProgress; until: readonly NodeId[]; returnTo: "/" | "/journey"; complete: boolean; recording: PlaySession | null };
type Settings = { muted: boolean; volume: number; subtitles: Subtitle };
type WatchState = {
  hydrated: boolean;
  playerId: string | null;
  mainRecording: PlaySession | null;
  progressUpdatedAt: string | null;
  main: MainProgress;
  replay: Replay | null;
  unlocked: Partial<Record<CheckpointId, MainProgress["from"]>>;
  settings: Settings;
  start: (reset?: boolean) => void;
  replayAt: (id: CheckpointId) => void;
  /** unlockedElsewhere: episodes the player unlocked in the final flow (see features/final/episodes.ts). */
  playEpisode: (id: EpisodeId, unlockedElsewhere?: readonly EpisodeId[]) => void;
  clearReplay: () => void;
  event: (event: StoryEvent, expected: NodeId) => boolean;
  tick: (node: NodeId, shotId: string, time: number) => void;
  selectFood: (category: number, id: string) => void;
  reviewBreakfast: (open: boolean) => void;
  selectPrayer: (category: number) => void;
  wish: () => boolean;
  put: (id: string, target?: number) => void;
  remove: (slot: number) => void;
  clearWords: () => void;
  check: () => void;
  setSettings: (settings: Partial<Settings>) => void;
  debugJump: (node: NodeId, card?: boolean) => void;
  unlockAll: () => void;
  reset: () => void;
};

const settingsSchema = z.object({
  muted: z.boolean(), volume: z.number().min(0).max(1), subtitles: z.enum(["th", "en", "off"]),
});
const nodeSchema = z.custom<NodeId>((id) => typeof id === "string" && Object.hasOwn(nodes, id));
const sequenceSchema = z.custom<SequenceId>((id) => nodeSchema.safeParse(id).success && nodes[id as NodeId].type === "sequence");
const episodeSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]);
const prayerIndex = z.number().int().min(0).max(8).nullable();
const selection = z.union([z.literal(0), z.literal(1)]).optional();
const progressSchema = z.object({
  started: z.boolean(), node: nodeSchema, episode: episodeSchema, scene: sequenceSchema, from: sequenceSchema,
  shotId: z.string(), time: z.number().min(0), done: z.boolean(),
  choices: z.object({ c1: selection, c2: selection, c3: selection }),
  food: z.array(z.string().refine((id) => Object.hasOwn(foodById, id)).nullable()).length(3),
  breakfast: z.enum(["traditional", "alternative"]).nullable(),
  breakfastReview: z.boolean().default(false),
  prayer: prayerIndex, blessing: prayerIndex,
  words: z.array(z.string().refine((id) => Object.hasOwn(wordById, id)).nullable()).length(4),
  attempts: z.number().int().min(0), solved: z.boolean(),
  completed: z.array(episodeSchema), unlocked: z.array(episodeSchema),
});
const baseSettings: Settings = { muted: false, volume: 0.85, subtitles: "th" };
const progressKey = "muay-film-v2";
let activePlayer: string | null = null;
const profileStorage = createJSONStorage(() => ({
  getItem: (key) => activePlayer ? localStorage.getItem(`${key}:${activePlayer}`) : null,
  setItem: (key, value) => { if (activePlayer) localStorage.setItem(`${key}:${activePlayer}`, value); },
  removeItem: (key) => { if (activePlayer) localStorage.removeItem(`${key}:${activePlayer}`); },
}));
const keepCheckpointsOnRestart = true;
const active = (state: WatchState) => state.replay?.progress ?? state.main;

function beginRecording(playerId: string | null, mode: PlaySession["mode"], entry: NodeId) {
  if (!playerId) return null;
  const session = openPlaySession(mode, entry);
  queueMovieEvent(playerId, session, { kind: "start" });
  return session;
}

function recording(state: WatchState) {
  return state.replay ? state.replay.recording : state.mainRecording;
}

type ResearchKind = (typeof eventKinds)[number];
type ResearchData = Parameters<typeof bufferResearchEvent>[2]["data"];
export function reportGameplay(kind: ResearchKind, target: string, data: ResearchData = {}) {
  const state = useMovieStore.getState();
  bufferResearchEvent(state.playerId, recording(state), { kind, target_id: target, data });
}

export function mayMeasureGameplay() {
  const state = useMovieStore.getState();
  return canRecordResearch(state.playerId, recording(state));
}

function capture<K extends keyof ResponseVersions>(state: WatchState, interaction: K, response: ResponseVersions[K][1]) {
  const session = recording(state);
  if (state.playerId && session) recordMovieResponse(state.playerId, session, interaction, active(state).from, 1, response);
}

function captureBreakfast(state: WatchState, progress: MainProgress, submission: "trial" | "final") {
  const matches = progress.food.flatMap((item_id, index) => item_id ? [{ item_id, target_id: breakfastTargets[index] }] : []);
  capture(state, "g1", { matches, submission });
}

function captureProgress(state: WatchState, previous: MainProgress, next: MainProgress) {
  const session = recording(state);
  if (!state.playerId || !session) return;
  const episodeIds = next.completed.filter((id) => !previous.completed.includes(id)).map(String);
  const complete = state.replay ? state.replay.until.includes(next.node) : next.done;
  if (complete) queueMovieEvent(state.playerId, session, { kind: "complete", episodeIds: episodeIds.length ? episodeIds : undefined });
  else if (episodeIds.length) queueMovieEvent(state.playerId, session, { kind: "progress", episodeIds });
}

function updateActive(state: WatchState, progress: MainProgress): Partial<WatchState> {
  if (state.replay) {
    return { replay: { ...state.replay, progress, complete: state.replay.until.includes(progress.node) } };
  }
  const node = nodes[progress.node];
  const unlocked = node.type === "choice" || node.type === "minigame"
    ? { ...state.unlocked, [node.id]: progress.from } : state.unlocked;
  return { main: progress, unlocked, progressUpdatedAt: new Date().toISOString() };
}

function resumed(saved: unknown, current: WatchState): WatchState {
  if (!saved || typeof saved !== "object") return current;
  const data = saved as Partial<WatchState>;
  const main = progressSchema.safeParse(data.main);
  const mainRecording = playSessionContract.safeParse(data.mainRecording);
  const settings = settingsSchema.safeParse(data.settings);
  const unlocked = Object.fromEntries(checkpointIds.flatMap((id) => {
    const source = data.unlocked?.[id];
    return source && Object.hasOwn(nodes, source) && nodes[source].type === "sequence" && nodes[source].nextNodeId === id
      ? [[id, source]] : [];
  }));
  return { ...current, main: main.success ? main.data : current.main, unlocked,
    progressUpdatedAt: main.success && typeof data.progressUpdatedAt === "string" && Number.isFinite(Date.parse(data.progressUpdatedAt)) ? data.progressUpdatedAt : null,
    mainRecording: main.success && main.data.started && mainRecording.success && mainRecording.data.mode === "main"
      && mainRecording.data.contentVersion === contentVersion ? mainRecording.data : null,
    settings: settings.success ? settings.data : current.settings };
}

export const useMovieStore = create<WatchState>()(persist((set, get) => {
  const edit = (node: NodeId, change: (progress: MainProgress, state: WatchState) => MainProgress) => {
    set((state) => {
      const progress = active(state);
      if (progress.node !== node || state.replay?.complete) return state;
      const next = change(progress, state);
      return next === progress ? state : updateActive(state, next);
    });
  };
  return {
    hydrated: false, playerId: null, mainRecording: null, progressUpdatedAt: null,
    main: freshProgress(), replay: null, unlocked: {}, settings: baseSettings,
    start: (reset) => set((state) => {
      const fresh = reset || !state.main.started;
      return {
        replay: null, main: fresh ? enter(freshProgress(), "s1") : state.main,
        progressUpdatedAt: fresh ? new Date().toISOString() : state.progressUpdatedAt,
        mainRecording: fresh ? beginRecording(state.playerId, "main", "s1") : state.mainRecording,
        unlocked: reset && !keepCheckpointsOnRestart ? {} : state.unlocked,
      };
    }),
    replayAt: (id) => set((state) => {
      const from = state.unlocked[id];
      if (!from) return state;
      const config = checkpoints[id];
      return { replay: { key: id, progress: enter(enter(freshProgress(), from), id), until: config.replayUntil, returnTo: "/journey", complete: false,
        recording: beginRecording(state.playerId, "checkpoint_replay", id) } };
    }),
    playEpisode: (id, unlockedElsewhere = []) => set((state) => {
      const episode = episodes.find((entry) => entry.id === id);
      if (!episode || !(state.main.unlocked.includes(id) || unlockedElsewhere.includes(id))) return state;
      if (!state.main.started) return { main: enter(freshProgress(), episode.start), replay: null, progressUpdatedAt: new Date().toISOString(),
        mainRecording: beginRecording(state.playerId, "main", episode.start) };
      if (state.main.episode === id && !state.main.done) return { replay: null };
      const routeStart: NodeId = id === 2 && state.main.choices.c1 === 1 ? "s1b"
        : id === 3 && state.main.breakfast === "alternative" ? "s3b"
        : id === 5 && state.main.choices.c2 === 1 ? "s5b"
        : id === 6 && state.main.choices.c3 !== undefined ? state.main.choices.c3 === 0 ? "s6a" : "s6b"
        : episode.start;
      return { replay: { key: "ep-" + id, progress: enter(freshProgress(), routeStart), until: [episode.boundary], returnTo: "/", complete: false,
        recording: beginRecording(state.playerId, "episode_replay", routeStart) } };
    }),
    clearReplay: () => set({ replay: null }),
    event: (event, expected) => {
      let changed = false;
      edit(expected, (progress, state) => {
        const next = advance(progress, event);
        changed = next !== progress;
        if (changed) {
          if (event.type === "choose") {
            const id = choices[event.id].options[event.option].id;
            capture(state, event.id, { selected_option_id: id });
            reportGameplay("branch", event.id, { value_id: id });
          }
          if (event.type === "taste") captureBreakfast(state, progress, "final");
          if (nodes[progress.node].type !== "sequence") reportGameplay("activity_complete", progress.node);
          captureProgress(state, progress, next);
        }
        return next;
      });
      return changed;
    },
    tick: (node, shotId, time) => edit(node, (progress) => progress.time === time && progress.shotId === shotId ? progress : { ...progress, shotId, time }),
    selectFood: (category, id) => edit("g1", (progress) => {
      if (progress.breakfastReview || !foodCategories[category]?.foods.some((food) => food.id === id)) return progress;
      if (progress.food[category] !== id) reportGameplay("food_selection", "g1", { value_id: id, other_id: breakfastTargets[category] });
      return { ...progress, food: progress.food.map((value, i) => i === category ? id : value) };
    }),
    reviewBreakfast: (open) => edit("g1", (progress, state) => {
      if (progress.breakfastReview === open || (open && !taste(progress.food))) return progress;
      if (open) captureBreakfast(state, progress, "trial");
      return { ...progress, breakfastReview: open };
    }),
    selectPrayer: (category) => edit("g2", (progress) =>
      revealPrayer(category, progress.blessing) === null ? progress : { ...progress, prayer: category }),
    wish: () => {
      let changed = false;
      edit("g2", (progress, state) => {
        const blessing = revealPrayer(progress.prayer, progress.blessing);
        changed = blessing !== null;
        if (blessing === null) return progress;
        capture(state, "g2", { selected_option_id: prayers[blessing].id });
        reportGameplay("wish", "g2", { value_id: prayers[blessing].id });
        return { ...progress, blessing };
      });
      return changed;
    },
    put: (word, target) => edit("g3", (progress) => progress.solved ? progress : { ...progress, words: placeWord(progress.words, word, target) }),
    remove: (slot) => edit("g3", (progress) => progress.solved ? progress : { ...progress, words: progress.words.map((word, i) => i === slot ? null : word) }),
    clearWords: () => edit("g3", (progress) => progress.solved ? progress : { ...progress, words: freshProgress().words }),
    check: () => edit("g3", (progress, state) => {
      const result = progress.solved ? null : checkSentence(progress.words);
      if (!result) return progress;
      capture(state, "g3", { submitted_order: progress.words.filter((word): word is string => word !== null) });
      for (const token of progress.words) if (token === "noodles" || token === "no") reportGameplay("distractor", "g3", { value_id: token });
      return { ...progress, words: result.slots, solved: result.correct, attempts: progress.attempts + Number(!result.correct) };
    }),
    setSettings: (settings) => set({ settings: { ...get().settings, ...settings } }),
    debugJump: (node, card) => {
      if (process.env.NODE_ENV !== "development") return;
      set((state) => {
        let main = enter(state.main, node);
        if (node === "g2") main = { ...main, prayer: card ? 0 : null, blessing: card ? 0 : null };
        if (node === "g3") main = { ...main, words: freshProgress().words, attempts: 0, solved: false };
        return { ...updateActive({ ...state, replay: null }, main), replay: null };
      });
    },
    unlockAll: () => {
      if (process.env.NODE_ENV !== "development") return;
      set((state) => ({
        unlocked: Object.fromEntries(checkpointIds.map((id) => [id, checkpoints[id].from])),
        main: { ...state.main, unlocked: episodes.map(({ id }) => id) },
      }));
    },
    reset: () => set({ main: freshProgress(), mainRecording: null, replay: null, unlocked: {}, progressUpdatedAt: new Date().toISOString() }),
  };
}, {
  name: progressKey, version: 3, storage: profileStorage,
  partialize: ({ main, mainRecording, unlocked, settings, progressUpdatedAt }) => ({ main, mainRecording, unlocked, settings, progressUpdatedAt }),
  merge: resumed,
  migrate: (saved, version) => {
    if (version >= 3 || !saved || typeof saved !== "object") return saved;
    const state = saved as Partial<WatchState>;
    // Older builds shipped with subtitles off and no Thai track.
    return state.settings?.subtitles === "off"
      ? { ...state, settings: { ...state.settings, subtitles: "th" } }
      : state;
  },
  skipHydration: true,
}));

export function setMoviePlayer(playerId: string | null) {
  if (activePlayer === playerId) return;
  activePlayer = null;
  useMovieStore.setState(useMovieStore.getInitialState());
  if (!playerId) return;

  activePlayer = playerId;
  void Promise.resolve(useMovieStore.persist.rehydrate()).then(() => {
    if (activePlayer !== playerId) return;
    const { main, mainRecording } = useMovieStore.getState();
    const session = mainRecording ?? (main.started && !main.done ? beginRecording(playerId, "main", main.node) : null);
    useMovieStore.setState({ hydrated: true, playerId, mainRecording: session });
  });
}

export function currentFrame(progress: MainProgress) {
  const item = nodes[progress.node];
  if (item.type === "sequence") return item.shots.find((shot) => shot.id === progress.shotId) ?? item.shots[0];
  return lastShot(item.type === "ending" ? "s7" : progress.from);
}

export function restoreMovieSnapshot(playerId: string, updatedAt: string, snapshot: unknown) {
  const current = useMovieStore.getState();
  if (current.playerId !== playerId || current.replay || !snapshot || typeof snapshot !== "object") return false;
  if (!Number.isFinite(Date.parse(updatedAt)) || Date.parse(updatedAt) <= Date.parse(current.progressUpdatedAt ?? "1970-01-01")) return false;
  const data = snapshot as Partial<WatchState>;
  if (!progressSchema.safeParse(data.main).success) return false;
  const restored = resumed({ ...data, settings: current.settings, progressUpdatedAt: updatedAt }, current);
  if (restored.main.started && !restored.main.done && !restored.mainRecording) {
    restored.mainRecording = beginRecording(playerId, "main", restored.main.node);
  }
  useMovieStore.setState(restored);
  return true;
}

export const selectProgress = (state: WatchState) => active(state);
