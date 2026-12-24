"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Check } from "lucide-react";
import type { Trip } from "@/features/final/progress";
import { finalFlowEpisodes } from "@/features/final/episodes";
import { copy } from "@/features/final/content";
import { ZhText } from "@/components/ui/Zh";
import { pinyinFor } from "@/data/pinyin";
import { episodes } from "@/data/episodes";
import { TitleToken } from "./TitleToken";
import { wishArt } from "@/features/final/Temple";
import { say } from "@/lib/zh-audio";
import { cinemaEase } from "@/lib/motion";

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
/** The title each part gives, in the same order as the stamps: 译 ordering food, 探 the wish, 食 wrapping dumplings. */
export const partTitles = [0, 2, 1] as const;
/** Titles on the card: one per finished part, plus the pre-test title (S5), which may be one of the same three. */
export function earnedTitles(trip: Trip) {
  const parts = earnedStamps(trip);
  return partTitles.filter((title, i) => i < parts || title === trip.title);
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

export type CardHighlight = {
  /** Stamp index that was just earned: plays the stamp press. */
  stamp?: number;
  /** The title that was just collected: its tassel drops into its slot. */
  title?: number;
  /** The level just went up. */
  level?: boolean;
};

/**
 * บัตรนักเดินทาง · TRAVELER CARD (Figma "Traveler Card / Front / Lv1–4", 1600×1000).
 * One card for every page. Layout uses container units so it keeps the Figma proportions at any width.
 * "แตะเพื่อพลิก" (or the folded corner) shows the memories on the back; the change uses the card's own reveal.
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
  const [side, setSide] = useState<"front" | "back" | null>(null);
  const level = cardLevel(trip);
  const earned = earnedStamps(trip);
  const owned = earnedTitles(trip);
  const id = travelerId(playerId);
  const journey = finalFlowEpisodes(trip);
  const done = journey.completed.length;
  const [levelTh, levelZh] = levels[level - 1].split(" ");
  const completedOn = trip.completed
    ? new Date(trip.completed + "T00:00:00").toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })
    : "";

  if (side === "back") return <TravelerCardBack trip={trip} name={name} wish={wish} className={className} onFlip={() => setSide("front")} />;
  return (
    <motion.article
      key="front"
      initial={side === "front" ? { opacity: 0, scale: reduced ? 1 : 0.9 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.88, ease: cinemaEase }}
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
          {partTitles.map((title) => {
            const has = owned.includes(title);
            const fresh = has && highlight?.title === title;
            return (
              <div key={title} className="tc-token-slot" data-fresh={fresh || undefined}>
                <TitleToken title={has ? title : undefined} drop={fresh} />
                {has && <p className="tc-title">{titles[title]}</p>}
              </div>
            );
          })}
        </div>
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
            const state = journey.completed.includes(ep) ? "done" : (journey.current ?? (done === 0 ? 1 : null)) === ep ? "now" : "next";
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
      </section>
      <button type="button" className="tc-flip" aria-label="แตะเพื่อพลิก ดูความทรงจำด้านหลังบัตร" onClick={() => setSide("back")}>
        <span>แตะเพื่อพลิก</span>
      </button>
    </motion.article>
  );
}

const placeStill = { WANG: 10, SUMMER: 11, NANLUO: 12, TSINGHUA: 13, SHICHAHAI: 14 } as const;
const phrases = [
  { zh: "你好", mission: "L01" },
  { zh: "来一根", mission: "L02" },
  { zh: "谢谢", mission: "L05" },
  { zh: "要饺子", mission: "L04" },
] as const;

/** Back of the card (Figma 766:10167, 420×263): only what this trip has really collected is shown. */
export function TravelerCardBack({ trip, name, wish = "", className, onFlip }: {
  trip: Trip; name: string; wish?: string; className?: string; onFlip?: () => void;
}) {
  const reduced = useReducedMotion();
  const level = cardLevel(trip);
  const spoken = phrases.filter((p) => trip.results[p.mission]?.passed);
  const wrapped = trip.filling.length > 0 && !!trip.telemetry?.WRAP5;
  return (
    <motion.article
      className={"tc tc-back" + (className ? " " + className : "")}
      data-level={level}
      aria-label="ด้านหลังบัตร ความทรงจำการเดินทาง"
      style={{ backgroundImage: `url(/figma/card/lv${level}.webp)` }}
      initial={onFlip ? { opacity: 0, scale: reduced ? 1 : 0.9 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.88, ease: cinemaEase }}
    >
      <header className="tcb-strip">
        <span>ความทรงจำการเดินทาง · MEMORIES</span>
        <span>{name} · Lv.{level}</span>
      </header>
      {trip.breakfast && (
        <figure className="tcb-photo" data-n="1">
          <i style={{ backgroundImage: "url(/final/4.webp)" }} />
          <b>{copy.C1[trip.breakfast === "P1A" ? 4 : 7]}</b>
          <small>ตอน 2 · ร้านมื้อเช้า</small>
        </figure>
      )}
      {wrapped && (
        <figure className="tcb-photo" data-n="2">
          <i style={{ backgroundImage: "url(/final/16.webp)" }} />
          <b>เกี๊ยวที่ห่อเอง</b>
          <small>ตอน 6 · ร้านเกี๊ยว</small>
        </figure>
      )}
      {trip.wish !== undefined && (
        <figure className="tcb-wish">
          {/* eslint-disable-next-line @next/next/no-img-element -- small SVG, already sized */}
          <img src={wishArt(trip.wish, true)} alt="" />
          <figcaption>
            <b>{copy.E1[3 + trip.wish]}</b>
            {wish && <small>{wish}</small>}
          </figcaption>
        </figure>
      )}
      {trip.results.L02?.passed && (
        <button type="button" className="tcb-note" onClick={() => say("这个，来一根。")} aria-label="ฟังเสียง 这个，来一根。">
          <b lang="zh-Hans">这个，来一根。</b>
          <i>zhège, lái yì gēn.</i>
          <span>อันนี้ เอาหนึ่งแท่งค่ะ</span>
          <span>▸ ฟังเสียง</span>
        </button>
      )}
      {spoken.length > 0 && (
        <div className="tcb-words">
          <small>คำจีนที่พูดได้</small>
          {spoken.map((p) => (
            <button key={p.zh} type="button" lang="zh-Hans" title={pinyinFor(p.zh)} aria-label={"ฟังเสียง " + p.zh} onClick={() => say(p.zh)}>
              {p.zh}
            </button>
          ))}
        </div>
      )}
      {trip.tickets.length > 0 && (
        <div className="tcb-tickets">
          <small>ตั๋วสถานที่ · ตอน 5</small>
          {trip.tickets.map((id) => (
            <span key={id} className="tcb-ticket">
              <i style={{ backgroundImage: `url(/final/${placeStill[id]}.webp)` }} />
              <b>{copy[id + "_TICKET"][3]}</b>
              <small lang="zh-Hans">{copy[id + "_TICKET"][4]}</small>
              <em lang="zh-Hans" aria-hidden="true">到</em>
            </span>
          ))}
        </div>
      )}
      {onFlip ? (
        <button type="button" className="tc-flip" aria-label="พลิกกลับด้านหน้า" onClick={onFlip} />
      ) : (
        <span className="tc-flip" aria-hidden="true" />
      )}
    </motion.article>
  );
}
