"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cinemaEase } from "@/lib/motion";
import { GoldenBloom, Sparkles } from "@/components/ui/GoldenBloom";
import { GameWindow, box, within } from "./Stage";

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

/**
 * D5, E5, G6 · a stamp is earned (Figma 763:4210, 764:4997, 764:5802): card and level line on the left; heading,
 * the memory card and the next clip on the right. Sequence is the one of CompletionScreen.
 */
export function StampReward({ card, level, note, heading, detail, memory, clip, button }: {
  card: React.ReactNode;
  level: React.ReactNode;
  note?: string;
  heading: string;
  detail: React.ReactNode;
  memory: { src: string; /** Topic written on the wish tag. */ tag?: string; title: React.ReactNode; sub: string };
  clip: { src: string; title: string; icon: React.ReactNode };
  button: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const at = within(140, 90);
  const rise = (delay: number) => ({
    initial: reduced ? { opacity: 0 } : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.55, delay, ease: cinemaEase },
  });
  const pop = (delay: number) => ({
    initial: reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: 16 },
    animate: { opacity: 1, scale: 1, y: 0 },
    transition: { type: "spring" as const, stiffness: 160, damping: 16, delay },
  });
  return (
    <GameWindow at={[140, 90, 1160, 630]} className="pf-stampreward">
      <p className="pf-at pf-gold" style={at(190, 130, undefined, undefined, 18)}>บัตรนักเดินทาง</p>
      <CardReveal style={at(190, 164, 540, 338)}>{card}</CardReveal>
      <motion.p className="pf-at pf-nowrap" style={at(190, 516, undefined, undefined, 18)} {...rise(0.9)}>{level}</motion.p>
      {note && <motion.p className="pf-at pf-muted" style={at(190, 546, undefined, undefined, 15)} {...rise(0.9)}>{note}</motion.p>}
      <motion.h1 className="pf-at pf-nowrap" style={at(780, 130, undefined, undefined, 40)} {...rise(1.0)}>{heading}</motion.h1>
      <motion.p className="pf-at pf-line" style={at(780, 188, 480, undefined, 17)} {...rise(1.12)}>{detail}</motion.p>
      <div className="pf-flat pf-pair">
        <motion.figure className="pf-at pf-keep pf-memory" style={at(780, 236, 230, 300)} {...pop(1.25)}>
          <small className="pf-at pf-nowrap" style={box(20, 16, undefined, undefined, 15)}>ความทรงจำที่เก็บได้</small>
          <span className="pf-at pf-memorypic" data-tag={memory.tag ? true : undefined} style={{ ...box(12, 46, 206, 150), backgroundImage: `url(${memory.src})` }}>
            {memory.tag && <i>{memory.tag}</i>}
          </span>
          <b className="pf-at" style={box(20, 206, 196, undefined, 17)}>{memory.title}</b>
          <small className="pf-at pf-nowrap pf-sub" style={box(20, 260, undefined, undefined, 14)}>{memory.sub}</small>
        </motion.figure>
        <motion.figure className="pf-at pf-keep pf-memory pf-nextclip" style={at(1030, 236, 230, 300)} {...pop(1.35)}>
          <small className="pf-at pf-nowrap" style={box(20, 16, undefined, undefined, 15)}>คลิปถัดไป</small>
          <span className="pf-at pf-memorypic" style={{ ...box(12, 46, 206, 150), backgroundImage: `url(${clip.src})` }} />
          <span className="pf-at pf-playmark" aria-hidden="true" style={box(91, 97, 48, 48)}>{clip.icon}</span>
          <b className="pf-at" style={box(20, 206, 196, undefined, 17)}>{clip.title}</b>
        </motion.figure>
      </div>
      <motion.div className="pf-flat" {...rise(1.55)}>{button}</motion.div>
    </GameWindow>
  );
}
