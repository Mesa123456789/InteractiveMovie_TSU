import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthScene } from "@/components/auth/AuthExperience";
import { ResearchEnrollment } from "@/components/auth/ResearchEnrollment";
import { ResearchAssessment } from "@/components/auth/ResearchAssessment";
import { identity, requirePlayer } from "@/lib/auth/player";
import { loadResearchStatus } from "@/lib/research/server";

export const dynamic = "force-dynamic";

export default async function ResearchPage() {
  await requirePlayer();
  const session = await identity();
  if (session.status !== "signed-in") redirect("/login");
  const status = await loadResearchStatus(session.supabase);
  return <AuthScene>
    <h1 className="text-3xl font-bold">Research participation</h1>
    {status?.available || status?.eligible || status?.status === "active" || status?.status === "completed"
      ? <ResearchEnrollment status={status} />
      : <p className="mt-4">Research enrollment is currently closed. You can still play the movie.</p>}
    {status?.eligible && <ResearchAssessment />}
    <Link className="action text mt-4" href="/">Back to the movie</Link>
  </AuthScene>;
}
