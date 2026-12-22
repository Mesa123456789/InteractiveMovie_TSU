"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { GoldenBloom, Sparkles } from "@/components/ui/GoldenBloom";
import { icon } from "@/data/figma-art";
import { Hint, box } from "./Stage";

/** Order matches copy.E1[3..8] and trip.wish (0–5). Art: Figma "ป้ายขอพร 176×310" (651:6911–651:7451). */
export const wishTags = ["health", "work", "study", "relation", "discover", "private"] as const;
export const wishArt = (i: number, selected = false) => `/figma/wish/${wishTags[i]}${selected ? "-selected" : ""}.svg`;

/** E1 · the six wish tags hanging from a gold rope; the chosen one lifts and sways. */
export function WishTags({ labels, chosen, choose }: { labels: readonly string[]; chosen?: number; choose: (i: number) => void }) {
  return (
    <div className="ff-rope" role="radiogroup" aria-label="เรื่องที่อยากฝากความหวัง">
      {labels.map((label, i) => (
        <button
          key={label}
          role="radio"
          aria-checked={chosen === i}
          className="ff-wish"
          data-tag={wishTags[i]}
          onClick={() => choose(i)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={wishArt(i, chosen === i)} alt="" draggable={false} />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * E3 · Figma "แตะค้างหมุนกงล้อ": hold the light ring to turn the prayer wheel. Progress accelerates while held and
 * stays where it is when released. Completion fires once, then the chosen tag is revealed in gold before moving on.
 */
export function PrayerWheel({ wish, label, title, hint, done }: {
  wish?: number; label: string; title: string; hint: string; done: () => void;
}) {
  const reduced = useReducedMotion();
  const [held, hold] = useState(false);
  // Whole percent only: the page redraws at most 100 times per turn instead of on every frame.
  const [percent, setPercent] = useState(0);
  const progress = useRef(0);
  const [revealed, reveal] = useState(false);
  const finished = useRef(false);
  const speed = useRef(0);

  useEffect(() => {
    if (!held || finished.current) return;
    let frame = 0;
    let before = performance.now();
    const tick = (now: number) => {
      const step = Math.min(64, now - before) / 1000;
      before = now;
      // Ease in: the wheel gathers speed the longer it is held (about 2.4s to a full turn).
      speed.current = Math.min(0.62, speed.current + step * 0.9);
      progress.current = Math.min(1, progress.current + speed.current * step);
      setPercent(Math.floor(progress.current * 100));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      speed.current = 0;
    };
  }, [held]);

  useEffect(() => {
    if (percent < 100 || finished.current) return;
    finished.current = true;
    hold(false);
    reveal(true);
    const timer = window.setTimeout(done, 1700);
    return () => window.clearTimeout(timer);
  }, [percent, done]);

  const start = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (finished.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    hold(true);
  };
  return (
    <section className="ff-wheelscene" data-held={held} data-done={revealed} style={{ "--turn": percent / 100 } as React.CSSProperties}>
      <div className="ff-wheel-photo" aria-hidden="true">
        <span className="ff-wheel-light" />
        {Array.from({ length: 10 }, (_, i) => <i key={i} className="ff-bokeh" style={{ "--i": i } as React.CSSProperties} />)}
      </div>
      {wish !== undefined && (
        <span className="ff-wheel-tag" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={wishArt(wish, true)} alt="" />
          <b>{label}</b>
        </span>
      )}
      <button
        className="ff-hold"
        aria-label={title}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        role="slider"
        disabled={revealed}
        onPointerDown={start}
        onLostPointerCapture={() => hold(false)}
        onPointerUp={() => hold(false)}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            hold(true);
          }
        }}
        onKeyUp={() => hold(false)}
        onBlur={() => hold(false)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg viewBox="0 0 180 180" aria-hidden="true">
          <circle cx="90" cy="90" r="84" className="ff-hold-track" />
          <circle cx="90" cy="90" r="84" className="ff-hold-fill" pathLength={100} strokeDasharray={`${percent} 100`} />
        </svg>
      </button>
      <div className="ff-tray">
        <div className="ff-tray-progress">
          <h2>{title} <i className="pf-icon" aria-hidden="true" style={{ "--icon": `url(${icon("hold")})` } as React.CSSProperties} /></h2>
          <div className="ff-bar" aria-hidden="true"><span style={{ width: percent + "%" }} /></div>
          <strong aria-live="off">{percent}%</strong>
        </div>
        <Hint style={box(820, 34, 500, 89)}>{hint}</Hint>
      </div>
      <AnimatePresence>
        {revealed && wish !== undefined && (
          <motion.div className="ff-wish-reveal" role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}>
            <GoldenBloom />
            {/* The same press as a new stamp on the traveler card (TravelerCard): transform and opacity only. */}
            <motion.figure initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.9, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.42, ease: [0.5, 0, 0.75, 0], delay: 0.3 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={wishArt(wish, true)} alt="" />
              <figcaption>{label}</figcaption>
              <span className="ff-wish-ring" aria-hidden="true" />
              <Sparkles count={12} />
            </motion.figure>
            <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.5 }}>
              ฝากความหวังไว้กับกงล้อแล้ว
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
