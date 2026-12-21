"use client";

import { motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import type { Trip } from "@/features/final/progress";
import { finalFlowEpisodes } from "@/features/final/episodes";
import { copy } from "@/features/final/content";
import { ZhText } from "@/components/ui/Zh";
import { Sparkles } from "@/components/ui/GoldenBloom";
import { episodes } from "@/data/episodes";
import { TitleToken } from "./TitleToken";

/** Trip titles (index = trip.title). Order matches the pre-test sections (S5). */
export const titles = ["นักสื่อสารข้ามภาษา", "นักชิมประจำทริป", "นักสำรวจเรื่องราว"];
export const levels = ["คนผ่านทาง 过客", "ลูกค้าหน้าใหม่ 新客", "คนคุ้นทาง 熟人", "ขาประจำแห่งปักกิ่ง 老顾客"];
/** Figma "Graphic Kit" stamps 言 愿 味. */
export const stamps = [
  { zh: "言", art: "yan", th: "สื่อสาร" },
  { zh: "愿", art: "yuan", th: "ความหวัง" },
  { zh: "味", art: "wei", th: "รสชาติ" },
] as const;

/** Stamps come from the three missions that award them (D5 言, E5 愿, G6 味). */
export function earnedStamps(trip: Trip) {
  return trip.results.L05?.passed ? 3 : trip.results.V02?.passed ? 2 : trip.results.L03?.passed ? 1 : 0;
}
export function cardLevel(trip: Trip) {
  const finished = trip.screen === "R5" || trip.post.length > 0 || trip.screen === "POST_START" || !!trip.completed;
  return finished ? 4 : Math.min(3, earnedStamps(trip) + 1);
}
/** Short public id derived from the signed-in account (no extra data is stored). */
export function travelerId(playerId: string) {
  const hex = playerId.replace(/[^0-9a-f]/gi, "").slice(0, 6).toUpperCase();
  return hex ? "TSU-" + hex : "";
}

/** Memories already on the trip (breakfast, wish, place tickets, fillings). Display only. */
export function tripMemories(trip: Trip, wish = "") {
  const breakfast = trip.breakfast && copy.C1[trip.breakfast === "P1A" ? 4 : 7];
  const wishTopic = trip.wish !== undefined ? copy.E1[3 + trip.wish] : "";
  const tickets = trip.tickets.map((id) => copy[id + "_TICKET"][3]);
  const filling = trip.filling.map((i) => (i === 8 ? "ข้าวโพด" : copy.F01[4 + 2 * i])).join(" · ");
  return [breakfast, [wishTopic, wish].filter(Boolean).join(" "), tickets.join(" · "), filling].filter(Boolean) as string[];
}

export type CardHighlight = {
  /** Stamp index that was just earned: plays the stamp press. */
  stamp?: number;
  /** The trip title was just collected: the tassel drops into its slot. */
  title?: boolean;
  /** The level just went up. */
  level?: boolean;
};

/**
 * บัตรนักเดินทาง · TRAVELER CARD (Figma "Traveler Card / Front / Lv1–4", 1600×1000).
 * One card for every page. Layout uses container units so it keeps the Figma proportions at any width.
 * No flip, no dog-ear: the memories that used to live on the back are listed on the front.
 */
export function TravelerCard({
  trip,
  name,
  playerId,
  wish = "",
  highlight,
  className,
}: {
  trip: Trip;
  name: string;
  playerId: string;
  wish?: string;
  highlight?: CardHighlight;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const level = cardLevel(trip);
  const earned = earnedStamps(trip);
  const title = trip.title;
  const id = travelerId(playerId);
  const journey = finalFlowEpisodes(trip);
  const done = journey.completed.length;
  const memories = tripMemories(trip, wish);
  const [levelTh, levelZh] = levels[level - 1].split(" ");
  const completedOn = trip.completed
    ? new Date(trip.completed + "T00:00:00").toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })
    : "";

  return (
    <article
      className={"tc" + (className ? " " + className : "")}
      data-level={level}
      aria-label={`บัตรนักเดินทาง ${name} ระดับ ${level} ${levelTh}`}
      style={{ backgroundImage: `url(/figma/card/lv${level}.webp)` }}
    >
      <span className="tc-sheen" aria-hidden="true" />
      <span className="tc-watermark" aria-hidden="true">北京</span>
      <header className="tc-strip">
        <span>บัตรนักเดินทาง · TRAVELER CARD</span>
        <span lang="zh">北京 BEIJING</span>
      </header>

      <section className="tc-left">
        <h2 className="tc-name" style={{ fontSize: name.length > 14 ? "4.2cqw" : name.length > 9 ? "5.4cqw" : undefined }}>
          {name}
        </h2>
        {id && <p className="tc-id">ID {id}</p>}
        <motion.p
          className="tc-level"
          key={highlight?.level ? "up" + level : "level"}
          initial={highlight?.level && !reduced ? { scale: 0.6, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 16, delay: 0.9 }}
        >
          Lv.{level} {levelTh} <ZhText interactive={false}>{levelZh}</ZhText>
        </motion.p>
        <div className="tc-tokens">
          <div className="tc-token-slot" data-fresh={highlight?.title || undefined}>
            <TitleToken title={title} drop={highlight?.title} />
            {highlight?.title && <Sparkles count={10} />}
          </div>
        </div>
        <p className="tc-title">
          {title === undefined ? "ฉายา · รอผลภารกิจ (ปลดล็อกหลัง Pretest)" : titles[title]}
        </p>
      </section>

      <span className="tc-divider" aria-hidden="true" />

      <section className="tc-right">
        <p className="tc-label">ตราการเดินทาง</p>
        <ul className="tc-stamps" aria-label={`ตราการเดินทาง ${earned} จาก 3`}>
          {stamps.map((s, i) => {
            const on = i < earned;
            const fresh = highlight?.stamp === i && on;
            const state = !on ? "empty" : level === 4 ? "gold" : "stamp";
            return (
              <li key={s.zh} data-on={on} data-fresh={fresh || undefined}>
                <motion.img
                  src={`/figma/stamp/${s.art}-${state}.svg`}
                  alt=""
                  initial={fresh && !reduced ? { scale: 1.9, opacity: 0, rotate: -8 } : false}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  transition={{ duration: 0.42, delay: 0.75, ease: [0.5, 0, 0.75, 0] }}
                />
                {fresh && <span className="tc-stamp-ring" aria-hidden="true" />}
                <span className="tc-stamp-name">
                  <span className="sr-only">{s.zh} </span>
                  {s.th}
                  {!on && <span className="sr-only"> (ยังไม่ได้รับ)</span>}
                </span>
              </li>
            );
          })}
        </ul>

        <p className="tc-label tc-status-label">จบการเดินทาง</p>
        {completedOn ? (
          <p className="tc-date">{completedOn}</p>
        ) : (
          <p className="tc-pending">
            <span aria-hidden="true" />— ปั๊มหลัง Post test —
          </p>
        )}

        <p className="tc-route">
          เส้นทาง · {done} / {episodes.length} ตอน
        </p>
        <ol className="tc-dots" aria-label={`ดูแล้ว ${done} จาก ${episodes.length} ตอน`}>
          {episodes.map(({ id: ep, title: epTitle }) => {
            const state = journey.completed.includes(ep) ? "done" : journey.current === ep ? "now" : "next";
            return (
              <motion.li
                key={ep}
                data-state={state}
                title={`ตอน ${ep} ${epTitle}`}
                initial={reduced ? false : { scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.35 + ep * 0.06, type: "spring", stiffness: 420, damping: 20 }}
              >
                {state === "done" ? <Check aria-label="ดูแล้ว" strokeWidth={3} /> : state === "now" ? ep : null}
              </motion.li>
            );
          })}
        </ol>
        {memories.length > 0 && (
          <p className="tc-memories" title={memories.join(" · ")}>
            <ZhText interactive={false}>{memories.join(" · ")}</ZhText>
          </p>
        )}
      </section>
    </article>
  );
}
