import { nodes } from "@/data/scenes";
import { restoreMovieSnapshot, useMovieStore } from "@/stores/useMovieStore";

export function syncGameplayResume(playerId: string) {
  const controller = new AbortController();
  let lastSynced: string | null = null;
  let inFlight = false;
  let loaded = false;

  async function load() {
    try {
      const response = await fetch("/api/gameplay-resume", { signal: controller.signal, cache: "no-store" });
      if (!response.ok || controller.signal.aborted) return;
      const { data, playerId: owner } = await response.json();
      if (!controller.signal.aborted && owner === playerId && data && restoreMovieSnapshot(playerId, data.updated_at, data.snapshot)) {
        lastSynced = data.updated_at;
      }
    } catch { /* Local playback remains available offline. */ }
    finally { loaded = true; }
  }

  async function save(leaving = false) {
    const state = useMovieStore.getState();
    if (!loaded || (inFlight && !leaving) || controller.signal.aborted || state.playerId !== playerId || state.replay
      || !state.progressUpdatedAt || state.progressUpdatedAt === lastSynced) return;
    const updatedAt = state.progressUpdatedAt;
    const { main, mainRecording, unlocked } = state;
    const current = nodes[main.node];
    const snapshot = { phase: "journey", episode_id: String(main.episode), scene_id: main.scene,
      shot_id: main.shotId, interaction_id: current.type === "choice" || current.type === "minigame" ? current.id : null,
      playback_position_seconds: main.time, completed_activities: main.completed.map(String), badges: [], main, mainRecording, unlocked };
    inFlight = true;
    try {
      const result = await fetch("/api/gameplay-resume", { method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, updatedAt, snapshot }), keepalive: leaving, signal: leaving ? undefined : controller.signal });
      if (result.ok) lastSynced = updatedAt;
    } catch { /* The current progress is already retained in the local player store. */ }
    finally { inFlight = false; }
  }

  function onPageHide() { void save(true); }
  void load();
  const timer = window.setInterval(() => { void save(); }, 10_000);
  window.addEventListener("pagehide", onPageHide);
  return () => {
    void save(true);
    controller.abort();
    clearInterval(timer);
    window.removeEventListener("pagehide", onPageHide);
  };
}
