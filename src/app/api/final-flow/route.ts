import { identity, playerState } from "@/lib/auth/player";
import { progress } from "@/features/final/progress";

async function player() {
  const session = await identity();
  return session.status === "signed-in" && (await playerState()).status === "ready" ? session : null;
}

export async function GET() {
  const session = await player();
  if (!session) return new Response(null, { status: 401 });
  const { data, error } = await session.supabase
    .from("final_flow_progress")
    .select("snapshot")
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (error) return new Response(null, { status: 503 });
  return Response.json(
    { playerId: session.user.id, trip: data?.snapshot ?? null },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function PUT(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return new Response(null, { status: 415 });
  const session = await player();
  if (!session) return new Response(null, { status: 401 });
  const raw = await request.text();
  if (raw.length > 24576) return new Response(null, { status: 413 });
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 422 });
  }
  if (body?.playerId !== session.user.id) return new Response(null, { status: 403 });
  const parsed = progress.safeParse(body.trip);
  if (!parsed.success || !parsed.data.revision) return new Response(null, { status: 422 });
  const { data, error } = await session.supabase.rpc("save_final_flow", { p_snapshot: parsed.data });
  return new Response(null, { status: error ? 503 : data ? 204 : 409 });
}
