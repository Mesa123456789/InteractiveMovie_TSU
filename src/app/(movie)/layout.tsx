import type { ReactNode } from "react";
import { PlayerSession } from "@/components/layout/PlayerSession";
import { requirePlayer } from "@/lib/auth/player";

export const dynamic = "force-dynamic";

export default async function MovieLayout({ children }: { children: ReactNode }) {
  const playerId = await requirePlayer();
  return <PlayerSession playerId={playerId}>{children}</PlayerSession>;
}
