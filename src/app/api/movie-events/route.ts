import { z } from "zod";
import { identity } from "@/lib/auth/player";
import { movieEventContract } from "@/lib/movie-data/contracts";
import { databaseEvent, saveMovieEvent } from "@/lib/movie-data/server";
import { loadResearchStatus, researchIngestionClient } from "@/lib/research/server";

const requestContract = z.strictObject({ playerId: z.uuid(), event: movieEventContract });
const bodyLimit = 24 * 1024;

async function readEvent(request: Request) {
  const stream = request.body?.getReader();
  if (!stream) return null;
  const decoder = new TextDecoder();
  let size = 0;
  let body = "";
  try {
    for (;;) {
      const { done, value } = await stream.read();
      if (done) return JSON.parse(body + decoder.decode()) as unknown;
      size += value.byteLength;
      if (size > bodyLimit) {
        await stream.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    stream.releaseLock();
  }
}

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return new Response(null, { status: 415 });
  }

  const session = await identity();
  if (session.status === "signed-out") return new Response(null, { status: 401 });
  if (session.status !== "signed-in") return new Response(null, { status: 503 });

  const submission = requestContract.safeParse(await readEvent(request));
  if (!submission.success) return new Response(null, { status: 422 });
  // A stale tab cannot send a former account's local queue into the current account.
  if (submission.data.playerId !== session.user.id) return new Response(null, { status: 403 });
  const event = databaseEvent(submission.data.event);
  if (!event) return new Response(null, { status: 422 });

  let error;
  if (event.kind === "response") {
    const research = await loadResearchStatus(session.supabase);
    if (!research?.eligible || !research.journey_started_after || Date.parse(event.session.started_at) < Date.parse(research.journey_started_after)) {
      return new Response(null, { status: 403 });
    }
    const ingestion = researchIngestionClient();
    if (!ingestion) return new Response(null, { status: 503 });
    // Ensure the consented run exists even if the lifecycle outbox and the research batch arrive out of order.
    const started = await saveMovieEvent(session.supabase, { kind: "start", session: event.session,
      occurred_at: event.session.started_at, client_event_id: event.client_event_id });
    if (started.error) return new Response(null, { status: 503 });
    ({ error } = await ingestion.rpc("record_research_journey_response", { p_owner: session.user.id, p_event: event }));
  } else {
    ({ error } = await saveMovieEvent(session.supabase, event));
  }
  if (!error) return new Response(null, { status: 204 });
  if (error.code === "42501") return new Response(null, { status: 403 });
  if (error.code === "22023" || error.code === "23514") return new Response(null, { status: 422 });
  return new Response(null, { status: 503 });
}
