"use client";

import { motion } from "motion/react";
import { cinemaEase } from "@/lib/motion";
import { mascotArt } from "@/data/mascot";

export type MascotPose = keyof typeof mascotArt | (string & {});

/**
 * Where the narrator mascot stands, left of the dialogue box and allowed to overlap its top edge.
 * Renders nothing until art exists in data/mascot.ts, so players never see a placeholder.
 */
export function MascotSlot({ pose = "default" }: { pose?: MascotPose }) {
  const src = (mascotArt as Record<string, string | undefined>)[pose] ?? mascotArt.default;
  if (!src) return null;
  return (
    <motion.img
      key={src}
      className="kd-mascot"
      src={src}
      alt=""
      aria-hidden="true"
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: cinemaEase }}
    />
  );
}
