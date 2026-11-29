import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthExperience } from "@/components/auth/AuthExperience";
import { supabaseConfig } from "@/lib/auth/config";

export const metadata: Metadata = { title: "Confirm Your Email", referrer: "no-referrer" };

export default async function ConfirmPage({ searchParams }: PageProps<"/auth/confirm">) {
  const { token_hash: hash, type } = await searchParams;
  if (typeof hash !== "string" || !/^[\w-]{1,512}$/.test(hash) || (type !== "email" && type !== "recovery")) {
    redirect("/login?notice=invalid-link");
  }

  const available = Boolean(supabaseConfig());
  return <AuthExperience mode={type === "email" ? "confirm" : "recover"} token={{ hash, type }}
    available={available} notice={available ? undefined : "Authentication is unavailable. Please try again later."} />;
}
