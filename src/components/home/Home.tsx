"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Play } from "lucide-react";
import { readTrip } from "@/features/final/progress";
import { useTrip } from "@/features/final/useTrip";
import { episodeStatuses } from "@/features/final/episodes";
import { asset, artwork, episodeArtwork } from "@/data/asset-mapping";
import { episodes } from "@/data/episodes";
import { episodeSummaries } from "@/data/episode-summaries";
import { Navbar } from "@/components/layout/Navbar";
import { useMovieStore } from "@/stores/useMovieStore";
import { nodes } from "@/data/scenes";
import { createTimeline } from "@/engine/playback-controller";
import { EpisodeDetail } from "./EpisodeDetail";
import { MovieTitleLogo } from "./MovieTitleLogo";
import { HomeDecorations } from "./HomeDecorations";
import { EpisodeCarousel } from "./EpisodeCarousel";
import { DebugPanel } from "@/components/layout/DebugPanel";
import type { EpisodeId } from "@/types/movie";


export function Home() {
  const router = useRouter();
  const main = useMovieStore((s) => s.main);
  const hydrated = useMovieStore((s) => s.hydrated);
  const [selected, setSelected] = useState<{ id: EpisodeId; origin: HTMLButtonElement } | null>(null);
  const viewport = useRef<HTMLElement>(null);
  const playerId = useMovieStore((s) => s.playerId);
  const [localTrip] = useState(() => readTrip(playerId ?? ""));
  // Database copy first (useTrip reconciles it with the local copy); the local copy only covers the first paint.
  const trip = useTrip(playerId ?? "").trip ?? localTrip;
  const progress = episodeStatuses(main, trip);
  const unlockedKey = progress.unlocked.join(",");

  // Unlock reveal: mark episodes unlocked since this player's last home visit (UI memory only, not progress).
  useEffect(() => {
    const frame = viewport.current;
    if (!hydrated || !playerId || !frame) return;
    const key = "tsu-seen-unlocked:" + playerId;
    let seen: number[] | null = null;
    try {
      seen = JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {}
    const unlocked = unlockedKey.split(",").map(Number);
    localStorage.setItem(key, JSON.stringify(unlocked));
    if (!Array.isArray(seen)) return;
    for (const id of unlocked) {
      if (seen.includes(id)) continue;
      frame.querySelector<HTMLElement>('.episode-card[data-episode="' + id + '"]')?.setAttribute("data-just-unlocked", "true");
    }
  }, [hydrated, playerId, unlockedKey]);

  // Subtle pointer parallax written to CSS variables so mouse movement stays off the React render path.
  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    let frameId = 0;
    let nextX = 0;
    let nextY = 0;
    const apply = () => {
      frameId = 0;
      node.style.setProperty("--parallax-x", String(nextX));
      node.style.setProperty("--parallax-y", String(nextY));
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      nextX = Number((((event.clientX / Math.max(1, window.innerWidth)) - 0.5) * 2).toFixed(3));
      nextY = Number((((event.clientY / Math.max(1, window.innerHeight)) - 0.5) * 2).toFixed(3));
      if (!frameId) frameId = window.requestAnimationFrame(apply);
    };
    const onPointerLeave = () => {
      nextX = 0;
      nextY = 0;
      if (!frameId) frameId = window.requestAnimationFrame(apply);
    };
    node.addEventListener("pointermove", onPointerMove, { passive: true });
    node.addEventListener("pointerleave", onPointerLeave);
    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      node.removeEventListener("pointermove", onPointerMove);
      node.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  const heroSrc =
    asset(artwork.hero.assetId, "image")?.src ??
    asset(artwork.hero.fallbackId, "image")?.src ??
    "/artwork/lantern-lit-winter-market.png";

  const isCompleted = Boolean(trip.completed) || main.done || progress.completed.length >= episodes.length;
  const isInProgress =
    !isCompleted &&
    (trip.revision > 0 || trip.screen !== "S3" || (main.started && !main.done) || progress.completed.length > 0);
  const ctaLabel = isCompleted ? "เดินทางอีกครั้ง" : isInProgress ? "เดินทางต่อ" : "เริ่มการเดินทาง";

  const spotlightId =
    progress.list.find((item) => item.status === "in_progress")?.id ??
    progress.list.find((item) => item.status === "available")?.id ??
    null;

  const activeNode = nodes[main.node];
  const duration = activeNode.type === "sequence" ? createTimeline(activeNode.shots).total : 0;
  const detail = selected ? episodes[selected.id - 1] : null;
  const detailLabel =
    detail && progress.status(detail.id) === "completed"
      ? "เล่นอีกครั้ง"
      : detail && progress.status(detail.id) === "in_progress"
        ? "ดูต่อ"
        : "เริ่มรับชม";

  return (
    <main className="home-page" ref={viewport}>
      <div className="hero-visual" aria-hidden="true">
        <Image src={heroSrc} unoptimized alt="" fill priority fetchPriority="high" loading="eager" sizes="100vw" />
      </div>
      <div className="hero-shade" aria-hidden="true" />
      <HomeDecorations />
      <Navbar />

      <div className="home-stage page-gutter">
        <section className="hero" aria-labelledby="film-title">
          <div className="hero-content">
            <MovieTitleLogo />
            <p className="hero-tag">ออกเดินทางไปเรียนรู้ภาษาและวัฒนธรรมจีนไปพร้อมกับหมวย</p>
            {/* One entry point: the journey plays the story clips with its quizzes and games (Figma "final Flow"). */}
            <div className="hero-actions" aria-busy={!hydrated}>
              <Link className="action primary hero-cta" href="/watch?flow=final">
                <span className="hero-cta-play" aria-hidden="true">
                  <Play size={15} fill="currentColor" strokeWidth={1.6} />
                </span>
                <span className="hero-cta-label">{ctaLabel}</span>
                <svg className="hero-cta-cloud" viewBox="0 0 64 28" fill="none" aria-hidden="true">
                  <path
                    d="M6 25C15 25 21 20 27 16C31 13.5 36.5 14 39.5 17.5C41.8 20.2 46 20 48.5 17.2C51.5 13.8 57.5 13.8 61 17.5"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                  <path
                    d="M22 25.5C28.5 25.5 33 22 37.5 19.5C40.5 17.8 44.5 18.8 46.5 21.5"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                </svg>
              </Link>
            </div>
          </div>
        </section>

        <EpisodeCarousel
          main={main}
          duration={duration}
          spotlightId={spotlightId}
          statusOf={progress.status}
          onSelect={(id, origin) => setSelected({ id, origin })}
        />
      </div>

      {detail && selected && (
        <EpisodeDetail
          title={detail.title}
          number={detail.id}
          summary={episodeSummaries[detail.id]}
          picture={asset(episodeArtwork[detail.id], "image") ?? asset(detail.image, "image")}
          origin={selected.origin}
          playable={hydrated && progress.status(detail.id) !== "locked"}
          label={detailLabel}
          close={() => setSelected(null)}
          play={() => router.push("/watch?ep=" + detail.id)}
        />
      )}
      {process.env.NODE_ENV === "development" && <DebugPanel />}
    </main>
  );
}
