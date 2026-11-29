"use server";

import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { z } from "zod";
import { emailFlowUrl } from "./config";
import { identity } from "./player";
import { parseProfile } from "./profile-schema";
import type { Database } from "@/lib/database.types";
import { clearRecoverySession, sessionClient, standaloneAuth } from "./supabase";

type Result = { error?: string; success?: string; field?: string };
const authUnavailable = "Authentication is unavailable. Please try again later.";
const invalidLink = "This link is invalid or has expired. Request a fresh link to continue.";
const emailSchema = z.string().trim().max(254).email();

function confirmedPassword(data: FormData): string | Result {
  const password = data.get("password");
  if (typeof password !== "string" || password.length < 6 || password.length > 1024) {
    return { error: "Enter a password with at least 6 characters.", field: "password" };
  }
  if (password !== data.get("confirmPassword")) {
    return { error: "Passwords do not match.", field: "confirmPassword" };
  }
  return password;
}

export async function signIn(_previous: Result, data: FormData): Promise<Result> {
  const email = emailSchema.safeParse(data.get("email"));
  const password = data.get("password");
  if (!email.success || typeof password !== "string" || !password || password.length > 1024) {
    return { error: "Enter a valid email address and password." };
  }

  const supabase = await sessionClient({ writable: true });
  if (!supabase) return { error: authUnavailable };
  const { error } = await supabase.auth.signInWithPassword({ email: email.data, password });
  if (error?.code === "email_not_confirmed") return { error: "Verify your email address before signing in." };
  if (error?.code === "invalid_credentials") return { error: "The email or password is incorrect." };
  if (error) return { error: authUnavailable };
  redirect("/");
}

export async function register(_previous: Result, data: FormData): Promise<Result> {
  const email = emailSchema.safeParse(data.get("email"));
  if (!email.success) return { error: "Enter a valid email address.", field: "email" };
  const password = confirmedPassword(data);
  if (typeof password !== "string") return password;

  const supabase = standaloneAuth();
  const redirectTo = emailFlowUrl();
  if (!supabase || !redirectTo) return { error: authUnavailable };
  const { data: registration, error } = await supabase.auth.signUp({
    email: email.data, password, options: { emailRedirectTo: redirectTo },
  });
  if (error?.code === "weak_password") return { error: "Choose a stronger password.", field: "password" };
  if (error && error.code !== "user_already_exists" && error.code !== "email_exists") {
    return { error: "Registration could not be completed. Try again in a moment." };
  }
  if (registration.session) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/login?notice=registered");
  }
  redirect("/login?notice=check-email");
}

export async function requestReset(_previous: Result, data: FormData): Promise<Result> {
  const email = emailSchema.safeParse(data.get("email"));
  if (!email.success) return { error: "Enter a valid email address.", field: "email" };
  const supabase = standaloneAuth();
  const redirectTo = emailFlowUrl();
  if (!supabase || !redirectTo) return { error: authUnavailable };

  const { error } = await supabase.auth.resetPasswordForEmail(email.data, { redirectTo });
  if (error && error.code !== "user_not_found") {
    return { error: "We could not request a reset link right now. Try again in a moment." };
  }
  return { success: "If an account exists for that email address, a reset link will arrive shortly." };
}

export async function confirmEmail(_previous: Result, data: FormData): Promise<Result> {
  const token_hash = data.get("token_hash");
  const type = data.get("type");
  if (typeof token_hash !== "string" || !/^[\w-]{1,512}$/.test(token_hash) || (type !== "email" && type !== "recovery")) {
    return { error: invalidLink };
  }

  const supabase = type === "recovery" ? await sessionClient({ recovery: true, writable: true }) : standaloneAuth();
  if (!supabase) return { error: authUnavailable };
  const { data: verification, error } = await supabase.auth.verifyOtp({ token_hash, type });
  if (error || !verification.session) return { error: invalidLink };

  if (type === "recovery") redirect("/auth/reset-password");
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?notice=confirmed");
}

export async function updatePassword(_previous: Result, data: FormData): Promise<Result> {
  const password = confirmedPassword(data);
  if (typeof password !== "string") return password;
  const recovery = await sessionClient({ recovery: true, writable: true });
  if (!recovery) return { error: authUnavailable };
  const { data: { user } } = await recovery.auth.getUser();
  if (!user) return { error: invalidLink };

  const { error } = await recovery.auth.updateUser({ password });
  if (error?.code === "weak_password") return { error: "Choose a stronger password.", field: "password" };
  if (error?.code === "same_password") return { error: "Choose a password different from your current one.", field: "password" };
  if (error) return { error: "We could not update your password. Try again or request a fresh reset link." };

  await recovery.auth.signOut({ scope: "global" });
  await clearRecoverySession();
  const existing = await sessionClient({ writable: true });
  await existing?.auth.signOut({ scope: "local" });
  redirect("/login?notice=password-updated");
}

export async function signOut(): Promise<Result> {
  const supabase = await sessionClient({ writable: true });
  if (!supabase) return { error: "ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง" };
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error && !isAuthSessionMissingError(error)) return { error: "ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง" };
  redirect("/login");
}

export async function saveProfile(_previous: Result, data: FormData): Promise<Result> {
  const session = await identity();
  if (session.status === "signed-out") redirect("/login");
  if (session.status !== "signed-in") return { error: authUnavailable };
  if (data.get("privacy_acknowledged") !== "yes") return { error: "Please read and accept how your information will be used." };

  const profile = parseProfile(data);
  if (!profile.success) {
    const issue = profile.error.issues[0];
    const field = String(issue.path[0]);
    return { field, error: issue.message };
  }

  const row = {
    id: session.user.id, ...profile.data, onboarding_completed: true, profile_version: 2,
  } satisfies Database["public"]["Tables"]["profiles"]["Insert"];
  const { error } = await session.supabase.from("profiles").upsert(row, { onConflict: "id", defaultToNull: false });
  if (error?.code === "PGRST204") return { error: "The gameplay profile migration is required before saving a new profile." };
  if (error) return { error: "We could not save your profile. Your answers are still here. Please try again." };
  redirect("/");
}
