import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthExperience } from "@/components/auth/AuthExperience";
import { emailFlowUrl, supabaseConfig } from "@/lib/auth/config";
import { playerState } from "@/lib/auth/player";

export const metadata: Metadata = {
  title: "Sign In | ร่วมค้นพบไปกับหมวย",
};

const notices: Record<string, string | undefined> = {
  registered: "Your account is ready. Sign in to continue.",
  "check-email": "If this address can be registered, a verification link will arrive shortly.",
  confirmed: "Your email is verified. Sign in to continue.",
  "password-updated": "Your password has been updated. Sign in with your new password.",
  "invalid-link": "This link is invalid or has expired. Request a new reset link or return to sign in.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { view, notice } = await searchParams;
  const mode = view === "register" || view === "reset" ? view : "login";
  const state = await playerState();
  if (mode === "login" && state.status === "ready") redirect("/");
  if (mode === "login" && state.status === "incomplete") redirect("/onboarding");

  const available = Boolean(supabaseConfig() && (mode === "login" || emailFlowUrl()));
  let message = typeof notice === "string" && Object.hasOwn(notices, notice) ? notices[notice] : undefined;
  if (!available || state.status === "unavailable") message = "Authentication is unavailable. Please try again later.";
  if (state.status === "profile-unavailable") message = "Your player profile could not be loaded. Please try again later.";

  return <AuthExperience mode={mode} notice={message} available={available} />;
}
