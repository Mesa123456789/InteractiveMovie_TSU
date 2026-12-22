"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cinemaEase } from "@/lib/motion";
import { ZhText } from "@/components/ui/Zh";
import { GoldenBloom, Sparkles } from "@/components/ui/GoldenBloom";
import { TitleToken } from "./TitleToken";
import { titles } from "./TravelerCard";

const seal = ["译", "食", "探"];

/**
 * S5 · รับฉายาประจำทริป (Figma 763:4778): heading, the tassel badge in the centre, the title, the
 * "เก็บลงบัตร" button. Ties in the pre-test let the player pick between the tied titles first.
 * Reveal: dark → golden light from the centre → badge springs in (0.6 → 1.05 → 1) → light sweep and sparks
 * → gentle swing → name → button. Collect: the badge drops away towards the card (next screen S6).
 */
export function TitleReward({
  copy,
  options,
  selected,
  onSelect,
  onCollect,
}: {
  /** content.ts S5: heading, sample title, seal line, button. */
  copy: readonly string[];
  options: number[];
  selected: number | undefined;
  onSelect: (title: number) => void;
  onCollect: (title: number) => void;
}) {
  const reduced = useReducedMotion();
  const [leaving, setLeaving] = useState(false);
  const title = selected ?? options[0];
  const choosing = options.length > 1;
  const ready = !choosing || selected !== undefined;
  const line = copy[2].split(" · ")[1] ?? "";
  const step = (delay: number) => ({
    initial: reduced ? { opacity: 0 } : { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, delay, ease: cinemaEase },
  });

  function collect() {
    if (leaving || !ready) return;
    setLeaving(true);
    setTimeout(() => onCollect(title), reduced ? 120 : 650);
  }

  return (
    <section className="title-reward" aria-labelledby="title-reward-heading">
      <motion.span
        className="title-reward-dark"
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      />
      <span className="title-reward-lights" aria-hidden="true">
        <i /><i /><i />
      </span>
      <GoldenBloom />
      <motion.p id="title-reward-heading" className="title-reward-kicker" {...step(0.2)}>
        {copy[0]}
      </motion.p>

      <div className="title-reward-stage" data-choosing={choosing || undefined}>
        {options.map((i) => {
          const active = i === title;
          const inner = (
            <motion.div
              className="title-reward-token"
              data-active={active}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              animate={
                leaving && active
                  ? { opacity: 0, scale: 0.42, y: 160 }
                  : { opacity: choosing && !active && selected !== undefined ? 0.55 : 1, scale: reduced ? 1 : [0.6, 1.05, 1], y: 0 }
              }
              transition={
                leaving
                  ? { duration: 0.6, ease: [0.55, 0, 0.75, 0.2] }
                  : { duration: 0.9, delay: 0.55, times: [0, 0.7, 1], ease: cinemaEase }
              }
            >
              <TitleToken title={i} swing={!leaving} className="title-reward-art" />
              {active && !reduced && <Sparkles count={16} />}
            </motion.div>
          );
          return choosing ? (
            <button
              key={i}
              type="button"
              className="title-reward-choice"
              aria-pressed={active && selected !== undefined}
              onClick={() => onSelect(i)}
            >
              {inner}
              <span>{titles[i]}</span>
            </button>
          ) : (
            <div key={i}>{inner}</div>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={title} className="title-reward-name" {...step(1.25)}>
          <h2>{titles[title]}</h2>
          <p>
            <ZhText interactive={false}>{seal[title]}</ZhText> · {line}
          </p>
        </motion.div>
      </AnimatePresence>

      <motion.div {...step(1.6)}>
        <button className="action primary" disabled={!ready || leaving} onClick={collect}>
          {copy[3]}
        </button>
        {choosing && selected === undefined && <p className="title-reward-hint">คะแนนเท่ากัน เลือกฉายาที่ชอบได้เลย</p>}
      </motion.div>
    </section>
  );
}
