"use client";

import { GoldCorners } from "@/components/ui/GoldCorners";
import { icon } from "@/data/figma-art";
import type { Trip } from "./progress";

/**
 * T01–T04 · how to play (Figma 852:3740, 852:3822, 852:3914, 852:3998). Shown once before each kind of activity.
 * Never scored: no mission result, no first attempt, and nothing here points at an answer.
 */
type Card = { icon: Parameters<typeof icon>[0]; title: string; text: string; demo: React.ReactNode };
type Tutorial = { title: string; sub: string; cards: Card[] };

const pic = (src: string) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src} alt="" draggable={false} />
);
const pill = (text: string, ghost = false) => <span className="tut-pill" data-ghost={ghost || undefined}>{text}</span>;

export const tutorials: Partial<Record<Trip["screen"], Tutorial>> = {
  T01: {
    title: "วิธีเล่น · เลือกอาหารและจำนวน",
    sub: "สำรวจจำนวนก่อนลองสั่ง",
    cards: [
      { icon: "tap", title: "แตะตัวอย่างอาหาร", text: "ดูภาพและจำนวนบนการ์ด", demo: pic("/figma/food/youtiao-1.webp") },
      { icon: "tap", title: "เลือกจำนวน", text: "แตะการ์ดเพื่อเลือกจำนวน", demo: pic("/figma/food/youtiao-2.webp") },
      { icon: "tap", title: "ยืนยัน", text: "ตรวจสอบตัวเลือกก่อนกดยืนยัน", demo: pill("ยืนยัน") },
    ],
  },
  T02: {
    title: "วิธีเล่น · เรียงประโยคภาษาจีน",
    sub: "แตะคำเพื่อฟังเสียง แล้วจัดคำลงช่องตามลำดับ",
    cards: [
      { icon: "listen", title: "แตะเพื่อฟัง", text: "แตะคำเพื่อฟังเสียงประกอบ", demo: <>{pic(icon("speaker-gold"))}{pill("แตะเพื่อฟัง")}</> },
      {
        icon: "drag", title: "จัดเรียงคำ", text: "ลากคำลงช่องว่าง",
        demo: <span className="tut-words">{pill("คำ A")}{pill("คำ B")}<i /><i /></span>,
      },
      { icon: "tap", title: "ยืนยัน", text: "เมื่อครบทุกช่อง กดยืนยันคำตอบ", demo: pill("ยืนยัน") },
    ],
  },
  T03: {
    title: "วิธีเล่น · ขอพรและหมุนกงล้อ",
    sub: "เลือกหมวดพร เขียนหรือเก็บไว้ในใจ แล้วเริ่มหมุน",
    cards: [
      {
        icon: "tap", title: "เลือกหมวดพร", text: "แตะป้ายที่ต้องการ",
        demo: <span className="tut-pair">{pic("/figma/wish/plaque-jade.webp")}{pic("/figma/wish/plaque-gold.webp")}</span>,
      },
      { icon: "tap", title: "เขียนหรือเก็บไว้ในใจ", text: "ผู้เล่นเลือกข้ามการเขียนได้", demo: <>{pill("เขียนคำอวยพร")}{pill("เก็บไว้ในใจ", true)}</> },
      {
        icon: "rotate", title: "แตะค้างเพื่อหมุน", text: "กดค้างจนแถบความคืบหน้าเต็ม",
        demo: <><span className="tut-hold">กดค้าง</span><span className="tut-bar"><b /></span></>,
      },
    ],
  },
  T04: {
    title: "วิธีเล่น · ห่อเกี๊ยวด้วยตัวเอง",
    sub: "เลือกไส้ แล้วลงมือทำทีละขั้น",
    cards: [
      { icon: "drag", title: "เลือกและวางไส้", text: "เลือกสูตร แล้วลากไส้ไปวางบนแป้ง", demo: pic("/figma/dumpling/pork-cabbage-1-filled.webp") },
      { icon: "fold", title: "พับและจีบ", text: "ลากขอบแป้ง แล้วแตะจุดที่ปรากฏ", demo: pic("/figma/dumpling/pork-cabbage-3-pleated.webp") },
      // Figma says "กดจนขอบสนิท", which is the answer to F03. Neutral wording keeps that question valid.
      { icon: "hold", title: "กดค้างและดูผล", text: "กดค้างจนวงแสงเต็ม แล้วดูไส้ข้างใน", demo: pic("/figma/dumpling/pork-cabbage-5-cut.webp") },
    ],
  },
};

export function TutorialScreen({ data, skip, start }: { data: Tutorial; skip: () => void; start: () => void }) {
  return (
    <section className="kit-panel tut" aria-labelledby="tutorial-title">
      <GoldCorners />
      <header>
        <h2 id="tutorial-title">{data.title}</h2>
        <p>{data.sub}</p>
      </header>
      <ol className="tut-cards">
        {data.cards.map((card, i) => (
          <li key={card.title}>
            <b className="tut-num">{i + 1}</b>
            <span className="tut-icon">{pic(icon(card.icon))}</span>
            <div className="tut-demo" aria-hidden="true">{card.demo}</div>
            <strong>{card.title}</strong>
            <p>{card.text}</p>
          </li>
        ))}
      </ol>
      <p className="tut-note">ดูวิธีเล่นก่อนเริ่มได้ ไม่มีการนับคะแนนในหน้านี้</p>
      <div className="kit-actions">
        <button className="action kit-dark" onClick={skip}>ข้าม</button>
        <button className="action primary" onClick={start}>เริ่มเล่น</button>
      </div>
    </section>
  );
}
