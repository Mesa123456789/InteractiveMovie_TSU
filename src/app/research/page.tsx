import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthScene } from "@/components/auth/AuthExperience";
import { ResearchEnrollment } from "@/components/auth/ResearchEnrollment";
import styles from "@/components/auth/auth.module.css";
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
    <header className={styles.heading}><h1>Research participation</h1></header>
    {status?.available || status?.eligible || status?.status === "active" || status?.status === "completed"
      ? <ResearchEnrollment status={status} />
      : <p className={styles.note}>Research enrollment is currently closed. You can still play the movie.</p>}
    {status?.eligible && <ResearchAssessment />}
    <Link className={styles.link + " " + styles.back} href="/">Back to the movie</Link>
  </AuthScene>;
}
