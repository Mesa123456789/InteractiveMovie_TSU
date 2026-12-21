"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cinemaEase } from "@/lib/motion";
import { ZhText } from "./Zh";
import { MascotSlot, type MascotPose } from "./MascotSlot";

export type DialoguePage = {
  /** Who is talking, or the topic of the fact. */
  speaker: string;
  /** Optional heading for this page, e.g. a place name with its Chinese. */
  title?: React.ReactNode;
  /** The line itself. Chinese inside it gets pinyin once the line has finished typing. */
  text: string;
  pose?: MascotPose;
};

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("th", { granularity: "grapheme" }) : null;
/** Thai vowels and tone marks are combining characters: type by grapheme so nothing renders broken mid-word. */
const graphemes = (text: string) => (segmenter ? [...segmenter.segment(text)].map((s) => s.segment) : [...text]);
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Visual-novel style dialogue for every "did you know" scene. Bottom of the screen, one short line at a time.
 * Click / tap / Space / Enter: finish the typewriter, then go to the next line, and after the last line `onDone`.
 * Taps on Chinese words play their audio and never advance the dialogue.
 */
export function KnowledgeDialogue({ pages, onDone, onPage }: {
  pages: DialoguePage[];
  onDone: () => void;
  onPage?: (index: number) => void;
}) {
  const [index, setIndex] = useState(0);
  // Characters typed for the current page; a new page starts from 0 (or complete when motion is reduced).
  const [progress, setProgress] = useState({ page: 0, n: reduced() ? Infinity : 0 });
  const done = useRef(false);
  const page = pages[index];
  const units = useMemo(() => graphemes(page.text), [page.text]);
  const typed = progress.page === index ? Math.min(progress.n, units.length) : reduced() ? units.length : 0;
  const complete = typed >= units.length;
  const setTyped = (n: number) => setProgress({ page: index, n });

  useEffect(() => {
    if (reduced()) return;
    // ~24 ms per character, but never more than 1.4 s per line so nobody waits.
    const step = Math.max(1, Math.ceil(units.length / (1400 / 24)));
    const timer = window.setInterval(() => {
      setProgress((p) => {
        const n = (p.page === index ? p.n : 0) + step;
        if (n >= units.length) window.clearInterval(timer);
        return { page: index, n: Math.min(units.length, n) };
      });
    }, 24);
    return () => window.clearInterval(timer);
  }, [units, index]);

  const advance = () => {
    if (!complete) return setTyped(units.length);
    if (index < pages.length - 1) {
      onPage?.(index + 1);
      return setIndex(index + 1);
    }
    if (done.current) return;
    done.current = true;
    onDone();
  };
  const advanceRef = useRef(advance);
  useEffect(() => {
    advanceRef.current = advance;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      const target = e.target as HTMLElement | null;
      if (target?.closest(".zh-tap, a, input, textarea, [role=dialog]") || e.repeat) return;
      if (target?.closest("button") && !target.closest(".kd-next")) return;
      e.preventDefault();
      advanceRef.current();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  return (
    <motion.section
      className="kd"
      aria-live="polite"
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: cinemaEase }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest(".zh-tap, .kd-next")) return;
        advance();
      }}
    >
      <MascotSlot pose={page.pose} />
      <div className="kd-box">
        <header className="kd-speaker">
          <span>{page.speaker}</span>
          <small aria-hidden="true">
            {index + 1} / {pages.length}
          </small>
        </header>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={index}
            className="kd-body"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: cinemaEase }}
          >
            {page.title && <h2 className="kd-title">{page.title}</h2>}
            <p className="kd-text">
              {complete ? (
                <ZhText>{page.text}</ZhText>
              ) : (
                <>
                  <span>{units.slice(0, typed).join("")}</span>
                  <span className="kd-rest" aria-hidden="true">{units.slice(typed).join("")}</span>
                </>
              )}
            </p>
          </motion.div>
        </AnimatePresence>
        <button
          type="button"
          className="kd-next"
          data-last={index === pages.length - 1}
          aria-label={index === pages.length - 1 ? "ไปต่อ" : "ข้อความถัดไป"}
          onClick={advance}
        />
      </div>
    </motion.section>
  );
}
