import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthScene } from "@/components/auth/AuthExperience";
import { OnboardingForm } from "@/components/auth/OnboardingForm";
import { SignOutForm } from "@/components/auth/SignOutForm";
import { privacyUrl } from "@/lib/auth/config";
import { playerState } from "@/lib/auth/player";

export const metadata: Metadata = { title: "Before Your Journey | ร่วมค้นพบไปกับหมวย" };
export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const state = await playerState();
  if (state.status === "ready") redirect("/");
  if (state.status !== "incomplete") redirect("/login");

  const { profile } = state;
  return <AuthScene>
    <OnboardingForm privacy={privacyUrl()} initial={{
      display_name: profile?.display_name ?? "",
    }} />
    <SignOutForm />
  </AuthScene>;
}
