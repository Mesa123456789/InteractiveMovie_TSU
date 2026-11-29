"use server";

import { revalidatePath } from "next/cache";
import { identity } from "@/lib/auth/player";
import { demographics } from "./contracts";
import { loadResearchStatus } from "./server";

export async function saveResearchChoice(_previous: { error?: string; saved?: boolean }, form: FormData): Promise<{ error?: string; saved?: boolean }> {
  const session = await identity();
  if (session.status !== "signed-in") return { error: "Sign in to change your research choice." };
  const state = await loadResearchStatus(session.supabase);
  const decision = form.get("decision");
  if (!state?.instrument_version || (decision !== "accepted" && decision !== "declined" && decision !== "withdrawn")) {
    return { error: "This research study is unavailable." };
  }
  const version = form.get("consent_version");
  if (decision !== "withdrawn" && (!state.available || version !== state.consent_version)) {
    return { error: "The research information changed. Reload the page before deciding." };
  }
  const formValues = demographics.safeParse({
    age_group: form.get("age_group"), china_visits: form.get("china_visits"),
    chinese_study: form.get("chinese_study"), gender: form.get("gender") || undefined,
  });
  if (decision === "accepted" && !formValues.success) return { error: "Choose your age group, China visits, and Chinese study duration." };
  const { error } = await session.supabase.rpc("set_research_consent", {
    p_decision: decision, p_instrument: state.instrument_version,
    p_consent_version: state.consent_version, p_demographics: decision === "accepted" && formValues.success ? formValues.data : null,
  });
  if (error) return { error: error.code === "42501" ? "The approved study rules do not currently allow this enrollment." : "Could not save your research choice." };
  revalidatePath("/research");
  return { saved: true };
}
