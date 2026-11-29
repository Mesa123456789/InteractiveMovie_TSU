import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthExperience } from "@/components/auth/AuthExperience";
import { sessionClient } from "@/lib/auth/supabase";

export const metadata: Metadata = { title: "Choose a New Password", referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  const supabase = await sessionClient({ recovery: true });
  const auth = await supabase?.auth.getUser();
  if (!auth?.data.user) redirect("/login?view=reset&notice=invalid-link");
  return <AuthExperience mode="update" />;
}
