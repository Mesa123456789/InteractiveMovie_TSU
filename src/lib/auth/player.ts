import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { cache } from "react";
import { redirect } from "next/navigation";
import { gameplayProfileSchema } from "./profile-schema";
import { sessionClient } from "./supabase";

export const identity = cache(async () => {
  const supabase = await sessionClient();
  if (!supabase) return { status: "unconfigured" } as const;
  const { data: { user }, error } = await supabase.auth.getUser();
  if (user) return { status: "signed-in", user, supabase } as const;
  if (!error || isAuthSessionMissingError(error) || error.status === 401 || error.status === 403) {
    return { status: "signed-out" } as const;
  }
  return { status: "unavailable" } as const;
});

export const playerState = cache(async () => {
  const session = await identity();
  if (session.status !== "signed-in") return session;

  const { data: profile, error } = await session.supabase.from("profiles")
    .select("display_name, onboarding_completed")
    .eq("id", session.user.id).maybeSingle();

  if (error) return { status: "profile-unavailable" } as const;
  const valid = gameplayProfileSchema.pick({ display_name: true }).safeParse(profile);
  if (profile?.onboarding_completed === true && valid.success) {
    return { status: "ready", userId: session.user.id, displayName: valid.data.display_name } as const;
  }
  return { status: "incomplete", profile } as const;
});

export const requirePlayer = cache(async () => {
  const state = await playerState();
  switch (state.status) {
    case "ready": return state.userId;
    case "incomplete": redirect("/onboarding");
    case "profile-unavailable": redirect("/login?notice=profile-unavailable");
    case "unavailable": redirect("/login?notice=auth-unavailable");
    default: redirect("/login");
  }
});
