"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cinemaEase } from "@/lib/motion";
import { GoldenBloom, Sparkles } from "@/components/ui/GoldenBloom";

/** Order matches copy.E1[3..8] and trip.wish (0–5). Art: Figma "ป้ายขอพร 176×310" (651:6911–651:7451). */
export const wishTags = ["health", "work", "study", "relation", "discover", "private"] as const;
export const wishArt = (i: number, selected = false) => `/figma/wish/${wishTags[i]}${selected ? "-selected" : ""}.svg`;

/** Figma "game window": wood panel, 2px gold line, 回纹 corners. */
export function GameWindow({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <section className={"ff-window " + className}>
      {["tl", "tr", "bl", "br"].map((corner) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={corner} className={"ff-corner ff-corner-" + corner} src="/figma/ui/corner-huiwen.svg" alt="" aria-hidden="true" />
      ))}
      {children}
    </section>
  );
}

/** Figma "คำใบ้ (Hint Box)": cream box with a gold accent bar. */
export function HintBox({ title = "คำใบ้", children }: { title?: string; children: React.ReactNode }) {
  return (
    <aside className="ff-hintbox">
      <small>{title}</small>
      <p>{children}</p>
    </aside>
  );
}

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
  const [held, hold] = useState(false);
  const [progress, setProgress] = useState(0);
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
      setProgress((p) => Math.min(1, p + speed.current * step));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      speed.current = 0;
    };
  }, [held]);

  useEffect(() => {
    if (progress < 1 || finished.current) return;
    finished.current = true;
    hold(false);
    reveal(true);
    const timer = window.setTimeout(done, 1700);
    return () => window.clearTimeout(timer);
  }, [progress, done]);

  const percent = Math.round(progress * 100);
  const start = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (finished.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    hold(true);
  };
  return (
    <section className="ff-wheelscene" data-held={held} data-done={revealed} style={{ "--turn": progress } as React.CSSProperties}>
      <div className="ff-wheel-photo" aria-hidden="true">
        <span className="ff-wheel-light" />
        {Array.from({ length: 10 }, (_, i) => <i key={i} className="ff-bokeh" style={{ "--i": i } as React.CSSProperties} />)}
      </div>
      {wish !== undefined && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="ff-wheel-tag" src={wishArt(wish, true)} alt="" aria-hidden="true" />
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
          <h2>{title}</h2>
          <div className="ff-bar" aria-hidden="true"><span style={{ width: percent + "%" }} /></div>
          <strong aria-live="off">{percent}%</strong>
        </div>
        <HintBox>{hint}</HintBox>
      </div>
      <AnimatePresence>
        {revealed && wish !== undefined && (
          <motion.div className="ff-wish-reveal" role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}>
            <GoldenBloom />
            <span className="ff-wish-flash" aria-hidden="true" />
            <motion.figure initial={{ opacity: 0, scale: 0.6, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.9, ease: cinemaEase, delay: 0.18 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={wishArt(wish, true)} alt="" />
              <figcaption>{label}</figcaption>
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
