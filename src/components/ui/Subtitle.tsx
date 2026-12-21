"use client";

import { AnimatePresence, motion } from "motion/react";
import { ZhText } from "./Zh";

/**
 * Film subtitle (Netflix-like): plain off-white text with a dark outline shadow, centred above the controls.
 * No box, no card, no typewriter: it must follow the video timing, so it only cross-fades between lines.
 * Separate from KnowledgeDialogue (scene facts) and narrative speech bubbles.
 */
export function Subtitle({ text, className = "" }: { text?: string; className?: string }) {
  return (
    <AnimatePresence initial={false} mode="wait">
      {text && (
        <motion.p
          key={text}
          className={("subtitle " + className).trim()}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
        >
          <ZhText interactive={false}>{text}</ZhText>
        </motion.p>
      )}
    </AnimatePresence>
  );
}
