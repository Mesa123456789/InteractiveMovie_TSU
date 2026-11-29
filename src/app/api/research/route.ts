import { identity } from "@/lib/auth/player";
import { researchRequest } from "@/lib/research/contracts";
import { loadResearchStatus } from "@/lib/research/server";

export async function GET() {
  const session = await identity();
  if (session.status !== "signed-in") return new Response(null, { status: 401 });
  const state = await loadResearchStatus(session.supabase);
  return Response.json({ playerId: session.user.id, eligible: Boolean(state?.eligible && state.journey_started_after),
    startedAt: state?.journey_started_after ?? null, completedAt: state?.completed_at ?? null,
    contentVersion: state?.content_version ?? null }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return new Response(null, { status: 415 });
  const session = await identity();
  if (session.status !== "signed-in") return new Response(null, { status: 401 });
  const raw = await request.text();
  if (raw.length > 32768) return new Response(null, { status: 413 });
  let input: unknown;
  try { input = JSON.parse(raw); } catch { return new Response(null, { status: 422 }); }
  const parsed = researchRequest.safeParse(input);
  if (!parsed.success) return new Response(null, { status: 422 });
  const data = parsed.data;
  if (data.action === "events" && data.playerId !== session.user.id) return new Response(null, { status: 403 });

  const result = data.action === "events"
    ? await session.supabase.rpc("record_research_events", { p_session: data.session, p_events: data.items })
    : data.action === "begin"
      ? await session.supabase.rpc("begin_research_assessment", { p_kind: data.kind, p_attempt: data.attempt })
      : data.action === "answer"
        ? await session.supabase.rpc("answer_research_assessment", { p_assessment: data.assessment, p_item: data.item,
          p_event: data.event, p_state: data.state, p_answer: data.answer ?? null })
        : await session.supabase.rpc("submit_research_assessment", { p_assessment: data.assessment });
  if (result.error) return new Response(null, { status: result.error.code === "42501" ? 403
    : result.error.code === "23505" ? 409 : result.error.code === "22023" || result.error.code === "23514" ? 422 : 503 });
  return Response.json(result.data, { headers: { "Cache-Control": "no-store" } });
}
