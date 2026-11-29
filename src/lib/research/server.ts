import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseConfig } from "@/lib/auth/config";
import { researchStatus } from "./contracts";

export async function loadResearchStatus(client: SupabaseClient) {
  const { data, error } = await client.rpc("research_state");
  if (error) return null;
  const result = researchStatus.safeParse(data);
  return result.success ? result.data : null;
}

export function researchIngestionClient() {
  const config = supabaseConfig();
  const key = process.env.SUPABASE_RESEARCH_SERVER_KEY;
  if (!config || !key) return null;
  return createClient(config.url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}
