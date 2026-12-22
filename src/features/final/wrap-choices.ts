import type { Trip } from "./progress";

/**
 * The player's wrapping decisions, stored as telemetry actions ("amount-1"). Questions, option order, values and
 * outcomes are the research definitions of "wrap-2" and stay the same in "wrap-3", which adds the hand movements
 * (actions starting with "w3-") after each decision. Do not reorder options: the index is the stored value.
 */
export const wrapQuestions = {
  1: [
    { key: "amount", label: "ใส่ไส้เท่าไหร่ดี?", options: ["ครึ่งช้อน", "1 ช้อน", "2 ช้อนพูน"] },
    { key: "place", label: "วางไส้ตรงไหน?", options: ["กลางแผ่นแป้ง", "ชิดขอบด้านหนึ่ง"] },
  ],
  2: [{ key: "fold", label: "พับแบบไหน?", options: ["พับครึ่งเป็นรูปพระจันทร์", "ยกขอบขึ้นมาประกบตรงกลาง"] }],
  4: [{ key: "seal", label: "ปิดขอบแบบไหน?", options: ["บีบให้ติดกันตลอดแนว", "แตะน้ำที่ขอบแล้วกด", "ปล่อยไว้แบบนี้ ไปต้มเลย"] }],
} as const;
export const maxPleats = 12;
export type WrapKey = "amount" | "place" | "fold" | "pleat" | "seal";
export type WrapChoices = Partial<Record<WrapKey, number>>;

/** Latest choice per key, read from WRAP1–4 telemetry (replays append; the last one wins). */
export function wrapChoices(trip: Trip) {
  const out: WrapChoices = {};
  for (const screen of ["WRAP1", "WRAP2", "WRAP3", "WRAP4"] as const)
    for (const a of trip.telemetry?.[screen]?.actions ?? []) {
      const [key, value] = a.split("-");
      if (["amount", "place", "fold", "pleat", "seal"].includes(key) && value !== undefined) out[key as WrapKey] = +value;
    }
  return out;
}

export function wrapOutcome(c: WrapChoices) {
  if (c.seal === 2) return "open_edge";
  if (c.amount === 2 && c.place === 1) return "too_full";
  if (c.amount === 2) return "plump";
  if (c.amount === 0) return "light";
  return "sealed";
}

export const outcomeText: Record<ReturnType<typeof wrapOutcome>, [string, string]> = {
  sealed: ["ทรงสวย ปิดสนิท", "ไส้พอดีคำ ขอบไม่แตกตอนต้ม"],
  plump: ["เกี๊ยวอวบแน่น", "ไส้จุใจ ห่อยากขึ้นนิด แต่ขอบยังปิดอยู่"],
  light: ["แป้งหนึบ ไส้น้อย", "กินได้ แต่รสไส้จะอ่อนกว่าที่ร้าน"],
  too_full: ["ไส้ทะลักนิดหน่อย", "ไส้เยอะและวางชิดขอบ ขอบเลยปิดได้ไม่สนิททั้งแนว"],
  open_edge: ["ขอบเปิดระหว่างต้ม", "ไส้บางส่วนหลุดลงน้ำ ครั้งหน้าลองกดขอบให้ติดกันก่อนต้ม"],
};
