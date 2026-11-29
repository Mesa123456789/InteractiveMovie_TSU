import type { SupabaseClient } from "@supabase/supabase-js";
import type { MovieEvent } from "./contracts";
import { registeredContent, registeredResponse } from "./registry";

export function databaseEvent(event: MovieEvent) {
  const { session, kind } = event;
  const content = registeredContent(session.contentVersion);
  if (!content?.entries.has(session.entryId) || Date.parse(event.occurredAt) < Date.parse(session.startedAt)) return null;

  const shared = {
    kind, occurred_at: event.occurredAt, client_event_id: event.clientEventId,
    session: { id: session.id, content_version: session.contentVersion, mode: session.mode,
      entry_id: session.entryId, started_at: session.startedAt },
  };

  if (event.kind === "response") {
    const response = registeredResponse(session.contentVersion, event.interactionId, event.responseSchemaVersion, event.sceneId, event.responseData);
    if (!response) return null;
    return {
      ...shared, interaction_id: event.interactionId, episode_id: response.episodeId,
      scene_id: event.sceneId, shot_id: response.shotId, interaction_type: response.type,
      response_schema_version: event.responseSchemaVersion, selected_option_id: response.selectedOptionId,
      response_data: response.data, result_data: response.resultData, is_correct: response.isCorrect,
    };
  }

  if (event.kind === "progress" || event.kind === "complete") {
    if (!event.episodeIds?.every((id) => content.episodes.includes(id)) && event.episodeIds !== undefined) return null;
    return { ...shared, episode_ids: event.episodeIds };
  }
  return shared;
}

export function saveMovieEvent(client: SupabaseClient, event: NonNullable<ReturnType<typeof databaseEvent>>) {
  return client.rpc("record_movie_event", { p_event: event });
}
