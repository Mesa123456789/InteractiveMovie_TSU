"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cinemaEase } from "@/lib/motion";
import { GoldenBloom, Sparkles } from "@/components/ui/GoldenBloom";

/** The traveler card coming out of golden light (same bloom, reveal and sparks as before; only the place is Figma's). */
export function CardReveal({ style, children }: { style: React.CSSProperties; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <div className="pf-at pf-cardbox completion-card" style={style}>
      <GoldenBloom />
      <GoldenBloom mode="breathe" />
      <motion.div
        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.86, filter: "brightness(1.7)" }}
        animate={{ opacity: 1, scale: 1, filter: "brightness(1)" }}
        transition={{ duration: 1, delay: 0.3, ease: cinemaEase }}
      >
        {children}
      </motion.div>
      <Sparkles count={16} />
    </div>
  );
}
