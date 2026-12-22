"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/** Figma "role token 令牌" art per trip title (index = trip.title), with its seal character. */
const tokens = [
  { art: "communicator", zh: "译" },
  { art: "foodie", zh: "食" },
  { art: "explorer", zh: "探" },
] as const;

/**
 * ป้ายพู่ (tassel badge). Locked shows the Figma dashed slot with "?".
 * `drop` plays the collect animation: the badge falls into its slot and settles with a small swing.
 */
export function TitleToken({ title, drop, swing, className }: { title?: number; drop?: boolean; swing?: boolean; className?: string }) {
  const reduced = useReducedMotion();
  const token = title === undefined ? null : tokens[title];
  if (!token)
    return (
      <span className={"title-token" + (className ? " " + className : "")} data-locked="true" aria-label="ยังไม่ได้รับฉายา">
        {/* eslint-disable-next-line @next/next/no-img-element -- small decorative SVG/cut-out, already sized */}
        <img src="/figma/card/token-locked.svg" alt="" />
        <b aria-hidden="true">?</b>
      </span>
    );
  return (
    <motion.span
      className={"title-token" + (className ? " " + className : "")}
      data-swing={swing || undefined}
      initial={drop && !reduced ? { y: "-60%", scale: 1.5, opacity: 0 } : false}
      animate={{ y: 0, scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 15, delay: 0.55 }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- small decorative SVG/cut-out, already sized */}
      <img src={`/figma/card/token-${token.art}.svg`} alt="" />
      <b lang="zh" aria-hidden="true">{token.zh}</b>
      <span className="title-token-sweep" aria-hidden="true" />
    </motion.span>
  );
}
