"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, Lock, Play } from "lucide-react";
import { episodes } from "@/data/episodes";
import { asset, episodeArtwork } from "@/data/asset-mapping";
import type { EpisodeStatus } from "@/features/final/episodes";
import type { EpisodeId, MainProgress } from "@/types/movie";

type EpisodeCarouselProps = {
  main: MainProgress;
  duration: number;
  spotlightId: EpisodeId | null;
  statusOf: (id: EpisodeId) => EpisodeStatus;
  onSelect: (id: EpisodeId, origin: HTMLButtonElement) => void;
};

export function EpisodeCarousel({
  main,
  duration,
  spotlightId,
  statusOf,
  onSelect,
}: EpisodeCarouselProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ down: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    down: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });
  const [dragging, setDragging] = useState(false);
  const [scrollState, setScrollState] = useState({
    canScroll: false,
    canPrev: false,
    canNext: false,
    pages: 1,
    page: 0,
  });

  const syncScroll = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const canScroll = maxScroll > 6;
    const pages = canScroll ? Math.max(2, Math.round(rail.scrollWidth / Math.max(1, rail.clientWidth))) : 1;
    const ratio = maxScroll > 0 ? rail.scrollLeft / maxScroll : 0;
    const page = canScroll ? Math.min(pages - 1, Math.round(ratio * (pages - 1))) : 0;
    setScrollState({
      canScroll,
      canPrev: canScroll && rail.scrollLeft > 8,
      canNext: canScroll && rail.scrollLeft < maxScroll - 8,
      pages,
      page,
    });
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    syncScroll();
    const observer = new ResizeObserver(syncScroll);
    observer.observe(rail);
    rail.addEventListener("scroll", syncScroll, { passive: true });
    window.addEventListener("resize", syncScroll, { passive: true });
    return () => {
      observer.disconnect();
      rail.removeEventListener("scroll", syncScroll);
      window.removeEventListener("resize", syncScroll);
    };
  }, [syncScroll]);

  const scrollByStep = (direction: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    const step = Math.max(220, Math.round(rail.clientWidth * 0.72));
    rail.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  const scrollToPage = (targetPage: number) => {
    const rail = railRef.current;
    if (!rail) return;
    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const pages = Math.max(2, scrollState.pages);
    const left = (targetPage / (pages - 1)) * maxScroll;
    rail.scrollTo({ left, behavior: "smooth" });
  };

  const onMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !scrollState.canScroll) return;
    const rail = railRef.current;
    if (!rail) return;
    dragRef.current = {
      down: true,
      startX: event.clientX,
      scrollLeft: rail.scrollLeft,
      moved: false,
    };
  };

  const onMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const rail = railRef.current;
    if (!drag.down || !rail) return;
    const delta = event.clientX - drag.startX;
    if (Math.abs(delta) > 8 && !drag.moved) {
      drag.moved = true;
      setDragging(true);
    }
    if (drag.moved) {
      rail.scrollLeft = drag.scrollLeft - delta;
    }
  };

  const onMouseEnd = () => {
    if (!dragRef.current.down) return;
    dragRef.current.down = false;
    window.setTimeout(() => {
      dragRef.current.moved = false;
      setDragging(false);
    }, 40);
  };

  return (
    <section className="episode-section" id="episodes" aria-labelledby="episodes-title">
      <div className="section-heading">
        <span className="section-knot" aria-hidden="true">
          <svg viewBox="0 0 28 28" fill="none">
            <path
              d="M14 3.5L18.2 7.7L14 11.9L9.8 7.7L14 3.5ZM14 16.1L18.2 20.3L14 24.5L9.8 20.3L14 16.1ZM3.5 14L7.7 9.8L11.9 14L7.7 18.2L3.5 14ZM16.1 14L20.3 9.8L24.5 14L20.3 18.2L16.1 14Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <circle cx="14" cy="14" r="2.2" fill="currentColor" />
          </svg>
        </span>
        <h2 id="episodes-title">เรื่องราวการเดินทาง</h2>
        <span className="section-divider" aria-hidden="true" />
      </div>

      <div className="episode-carousel-shell">
        <div
          ref={railRef}
          className={`episode-rail${dragging ? " is-dragging" : ""}`}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseEnd}
          onMouseLeave={onMouseEnd}
        >
          {episodes.map((episode, index) => {
            const status = statusOf(episode.id);
            const unlocked = status !== "locked";
            const complete = status === "completed";
            const active = status === "in_progress";
            const isSpotlight = unlocked && spotlightId === episode.id;
            const watching = main.started && !main.done && main.episode === episode.id;
            const progressRatio = complete
              ? 1
              : watching
                ? duration
                  ? Math.min(1, Math.max(0.16, main.time / duration))
                  : 0.48
                : active
                  ? 0.42
                  : 0;
            const picture = asset(episodeArtwork[episode.id], "image") ?? asset(episode.image, "image");
            const cardAria = `${episode.title} — ${
              complete ? "รับชมแล้ว" : active ? "กำลังเดินทาง" : unlocked ? "พร้อมรับชม" : "ยังไม่ปลดล็อก"
            }`;

            return (
              <div
                className="episode-card-reveal"
                key={episode.id}
                style={{ ["--card-index" as string]: index }}
              >
                <button
                  type="button"
                  className="episode-card"
                  data-episode={episode.id}
                  data-locked={!unlocked}
                  data-status={status}
                  data-spotlight={isSpotlight ? "true" : undefined}
                  aria-haspopup="dialog"
                  aria-label={cardAria}
                  onClick={(event) => {
                    if (dragRef.current.moved) {
                      event.preventDefault();
                      return;
                    }
                    onSelect(episode.id, event.currentTarget);
                  }}
                >
                  <span className="episode-image">
                    {picture && (
                      <Image
                        src={picture.src}
                        alt=""
                        fill
                        loading="eager"
                        sizes="(max-width: 630px) 62vw, 16vw"
                      />
                    )}
                    <span className="episode-shade" />
                    <span className="episode-code">EP.{String(episode.id).padStart(2, "0")}</span>

                    {!unlocked && (
                      <span className="episode-lock-badge" aria-hidden="true">
                        <Lock size={19} strokeWidth={1.8} />
                      </span>
                    )}

                    <span className="episode-overlay-bottom">
                      <span className="episode-overlay-head">
                        <strong className="episode-title-text">{episode.title}</strong>
                        {isSpotlight && (
                          <span className="episode-play-pill" aria-hidden="true">
                            <Play size={13} fill="currentColor" strokeWidth={1.6} />
                          </span>
                        )}
                      </span>
                      <span className="episode-track">
                        <motion.span
                          className="episode-meter"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: progressRatio }}
                          transition={{ duration: 0.6, delay: 0.25 + index * 0.05, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </span>
                    </span>
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {scrollState.canScroll && (
        <div className="rail-controls">
          <button
            type="button"
            className="rail-arrow rail-arrow-prev"
            aria-label="เลื่อนดูตอนก่อนหน้า"
            disabled={!scrollState.canPrev}
            onClick={() => scrollByStep(-1)}
          >
            <ChevronLeft size={16} strokeWidth={1.9} aria-hidden="true" />
          </button>

          {scrollState.pages > 1 && (
            <div className="rail-dots" role="tablist" aria-label="หน้าของรายการตอน">
              {Array.from({ length: scrollState.pages }, (_, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={scrollState.page === idx}
                  aria-label={`แสดงรายการตอนชุดที่ ${idx + 1}`}
                  className={`rail-dot${scrollState.page === idx ? " is-active" : ""}`}
                  onClick={() => scrollToPage(idx)}
                />
              ))}
            </div>
          )}

          <button
            type="button"
            className="rail-arrow rail-arrow-next"
            aria-label="เลื่อนดูตอนถัดไป"
            disabled={!scrollState.canNext}
            onClick={() => scrollByStep(1)}
          >
            <ChevronRight size={16} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
