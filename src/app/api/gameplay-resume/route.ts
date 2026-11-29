import { z } from "zod";
import { identity } from "@/lib/auth/player";
import { stableId } from "@/lib/movie-data/contracts";

const requestSchema = z.strictObject({ playerId: z.uuid(), updatedAt: z.iso.datetime(), snapshot: z.strictObject({
  phase: z.enum(["pack","journey","guide","review"]), episode_id: stableId, scene_id: stableId, shot_id: stableId,
  interaction_id: stableId.nullable(), playback_position_seconds: z.number().finite().min(0).max(86400),
  completed_activities: z.array(stableId).max(256), badges: z.array(stableId).max(256),
  main: z.record(z.string(), z.unknown()), mainRecording: z.record(z.string(), z.unknown()).nullable(), unlocked: z.record(z.string(),z.unknown()),
}) });

export async function GET() {
  const session = await identity();
  if (session.status !== "signed-in") return new Response(null, { status: 401 });
  const { data, error } = await session.supabase.from("gameplay_resume").select("snapshot,updated_at").eq("user_id",session.user.id).maybeSingle();
  if (error) return new Response(null, { status: 503 });
  return Response.json({ data, playerId: session.user.id }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return new Response(null, { status: 415 });
  const session = await identity();
  if (session.status !== "signed-in") return new Response(null, { status: 401 });
  const raw = await request.text();
  if (raw.length > 24576) return new Response(null, { status: 413 });
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return new Response(null, { status: 422 }); }
  const parsed = requestSchema.safeParse(value);
  if (!parsed.success) return new Response(null, { status: 422 });
  if (parsed.data.playerId !== session.user.id) return new Response(null, { status: 403 });
  const { error } = await session.supabase.rpc("save_gameplay_resume", { p_snapshot: parsed.data.snapshot, p_updated_at: parsed.data.updatedAt });
  if (error) return new Response(null, { status: error.code === "22023" ? 422 : 503 });
  return new Response(null, { status: 204 });
}
