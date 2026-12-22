"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cinemaEase } from "@/lib/motion";
import { GoldenBloom, Sparkles } from "./GoldenBloom";

export type Memory = { src: string; alt: string; /** Transparent cut-out (sits on the background) or a photo (soft frame). */ cutout: boolean };

/**
 * Achievement / episode-complete screen (Figma D5 "Layout ตาม Web Flow v2"): left = traveler card with a glow,
 * right = heading, reward line, the memory picture straight on the background, and one button.
 * Display only: progress is saved before this appears, so replays never record anything twice.
 * Sequence: bloom → card reveal (light sweep, stamp/title inside the card) → memory → staggered text → button.
 */
export function CompletionScreen({
  card,
  kicker,
  heading,
  detail,
  memory,
  actions,
  overlay,
}: {
  card: React.ReactNode;
  kicker?: string;
  heading: string;
  detail?: React.ReactNode;
  memory?: Memory;
  actions: React.ReactNode;
  /** Shown above the current screen (episode end) instead of as the screen itself. */
  overlay?: boolean;
}) {
  const reduced = useReducedMotion();
  const rise = (delay: number) => ({
    initial: reduced ? { opacity: 0 } : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.55, delay, ease: cinemaEase },
  });
  return (
    <motion.section
      className="completion"
      data-overlay={overlay || undefined}
      role={overlay ? "dialog" : undefined}
      aria-modal={overlay || undefined}
      aria-labelledby="completion-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, ease: cinemaEase }}
    >
      <div className="completion-card">
        <GoldenBloom />
        <GoldenBloom mode="breathe" />
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.86, filter: "brightness(1.7)" }}
          animate={{ opacity: 1, scale: 1, filter: "brightness(1)" }}
          transition={{ duration: 1, delay: 0.3, ease: cinemaEase }}
        >
          {card}
        </motion.div>
        <Sparkles count={16} />
      </div>
      <div className="completion-text">
        {kicker && <motion.p className="completion-kicker" {...rise(0.9)}>{kicker}</motion.p>}
        <motion.h1 id="completion-title" {...rise(1.0)}>{heading}</motion.h1>
        {detail && <motion.p {...rise(1.12)}>{detail}</motion.p>}
        {memory && (
          <motion.figure
            className="completion-memory"
            data-cutout={memory.cutout}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 160, damping: 16, delay: 1.25 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- small decorative SVG/cut-out, already sized */}
            <img src={memory.src} alt={memory.alt} />
          </motion.figure>
        )}
        <motion.div className="completion-actions" {...rise(1.55)}>{actions}</motion.div>
      </div>
    </motion.section>
  );
}
