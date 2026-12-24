"use client";

import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { setMoviePlayer, useMovieStore } from "@/stores/useMovieStore";
import { Loading } from "@/components/ui/Loading";
import { ResponseDelivery } from "./ResponseDelivery";
import { connectResearch } from "@/lib/research/client";
import { syncGameplayResume } from "@/lib/movie-data/resume-client";

export function PlayerSession({ playerId, children }: { playerId: string; children: ReactNode }) {
  const ready = useMovieStore((state) => state.hydrated && state.playerId === playerId);
  useLayoutEffect(() => {
    setMoviePlayer(playerId);
    return () => setMoviePlayer(null);
  }, [playerId]);
  useEffect(() => connectResearch(playerId), [playerId]);
  useEffect(() => { if (ready) return syncGameplayResume(playerId); }, [playerId, ready]);

  return ready ? <>{children}<ResponseDelivery key={playerId} playerId={playerId} /></>
    : <Loading />;
}
