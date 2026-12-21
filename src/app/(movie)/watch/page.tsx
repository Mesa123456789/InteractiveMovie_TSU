import { FinalFlow } from "@/features/final/FinalFlow";
import { checkpointScreens, type EntryRequest } from "@/features/final/episode-entry";
import { playerState, requirePlayer } from "@/lib/auth/player";
import type { CheckpointId, EpisodeId } from "@/types/movie";

/**
 * The only player. Home hero and resume open the saved journey; an episode card (?ep=N) or a journey
 * replay point (?at=c1…g3) opens the same player on that part of the story. (?flow=final is the older link.)
 */
export default async function Page({ searchParams }: PageProps<"/watch">) {
  const playerId = await requirePlayer();
  const state = await playerState();
  const name = state.status === "ready" ? state.displayName : "";
  const params = await searchParams;
  const ep = Number(params.ep);
  const at = String(params.at ?? "");
  const request: EntryRequest = {
    episode: Number.isInteger(ep) && ep >= 1 && ep <= 6 ? (ep as EpisodeId) : undefined,
    checkpoint: at in checkpointScreens ? (at as CheckpointId) : undefined,
  };
  return <FinalFlow key={playerId + JSON.stringify(request)} playerId={playerId} name={name} request={request} />;
}
