"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { cinemaEase } from "@/lib/motion";
import { ZhText } from "@/components/ui/Zh";
import type { Trip } from "./progress";
import type { ScreenRecorder } from "./telemetry";

/**
 * Dumpling wrap · "wrap-2". The player makes the decisions (amount, placement, fold, pleats, seal); no step is shown
 * as the right one before the end, and every common home variant (moon fold or corner fold, any pleat count) is
 * accepted. WRAP5 cuts the dumpling open and explains what the choices led to. Unscored: mission 9 (F03) is the
 * assessed item, and WRAP1–4 no longer hint at its answer.
 *
 * Choices are stored as telemetry actions ("amount-1"), so the outcome survives a refresh without a schema change.
 */
export const wrapQuestions = {
  WRAP1: [
    { key: "amount", label: "ใส่ไส้เท่าไหร่ดี?", options: ["ครึ่งช้อน", "1 ช้อน", "2 ช้อนพูน"] },
    { key: "place", label: "วางไส้ตรงไหน?", options: ["กลางแผ่นแป้ง", "ชิดขอบด้านหนึ่ง"] },
  ],
  WRAP2: [{ key: "fold", label: "พับแบบไหน?", options: ["พับครึ่งเป็นรูปพระจันทร์", "ยกขอบขึ้นมาประกบตรงกลาง"] }],
  WRAP4: [{ key: "seal", label: "ปิดขอบแบบไหน?", options: ["บีบให้ติดกันตลอดแนว", "แตะน้ำที่ขอบแล้วกด", "ปล่อยไว้แบบนี้ ไปต้มเลย"] }],
} as const;
type Key = "amount" | "place" | "fold" | "pleat" | "seal";

/** Latest choice per key, read from WRAP1–4 telemetry (replays append; the last one wins). */
export function wrapChoices(trip: Trip) {
  const out: Partial<Record<Key, number>> = {};
  for (const screen of ["WRAP1", "WRAP2", "WRAP3", "WRAP4"] as const)
    for (const a of trip.telemetry?.[screen]?.actions ?? []) {
      const [key, value] = a.split("-");
      if (["amount", "place", "fold", "pleat", "seal"].includes(key) && value !== undefined) out[key as Key] = +value;
    }
  return out;
}

export function wrapOutcome(c: Partial<Record<Key, number>>) {
  if (c.seal === 2) return "open_edge";
  if (c.amount === 2 && c.place === 1) return "too_full";
  if (c.amount === 2) return "plump";
  if (c.amount === 0) return "light";
  return "sealed";
}

const outcomeText: Record<string, [string, string]> = {
  sealed: ["ทรงสวย ปิดสนิท", "ไส้พอดีคำ ขอบไม่แตกตอนต้ม"],
  plump: ["เกี๊ยวอวบแน่น", "ไส้จุใจ ห่อยากขึ้นนิด แต่ขอบยังปิดอยู่"],
  light: ["แป้งหนึบ ไส้น้อย", "กินได้ แต่รสไส้จะอ่อนกว่าที่ร้าน"],
  too_full: ["ไส้ทะลักนิดหน่อย", "ไส้เยอะและวางชิดขอบ ขอบเลยปิดได้ไม่สนิททั้งแนว"],
  open_edge: ["ขอบเปิดระหว่างต้ม", "ไส้บางส่วนหลุดลงน้ำ ครั้งหน้าลองกดขอบให้ติดกันก่อนต้ม"],
};

function Choice({ label, options, value, choose }: {
  label: string; options: readonly string[]; value?: number; choose: (i: number) => void;
}) {
  return (
    <fieldset className="ff-wrap-q">
      <legend>{label}</legend>
      <div role="radiogroup" aria-label={label}>
        {options.map((o, i) => (
          <button key={o} role="radio" aria-checked={value === i} className="ff-paper" onClick={() => choose(i)}>
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function WrapStep({ step, t, trip, tm, image, filling, next, back }: {
  step: number;
  t: readonly string[];
  trip: Trip;
  tm: ScreenRecorder;
  image: (i: number) => React.ReactNode;
  filling: React.ReactNode;
  next: () => void;
  back?: () => void;
}) {
  const screen = ("WRAP" + step) as keyof typeof wrapQuestions;
  const questions = wrapQuestions[screen] ?? [];
  const [values, setValues] = useState<Partial<Record<Key, number>>>({});
  const [pleats, setPleats] = useState(0);
  const [cut, setCut] = useState(false);
  const set = (key: Key, i: number) => {
    if (values[key] !== undefined && values[key] !== i) tm.change();
    tm.action(key + "-" + i);
    setValues({ ...values, [key]: i });
  };
  const ready = step === 3 || step === 5 ? step !== 5 || cut : questions.every((q) => values[q.key] !== undefined);
  const choices = { ...wrapChoices(trip) };
  const outcome = wrapOutcome(choices);
  const [head, body] = outcomeText[outcome];
  const art = step === 1 ? filling : step === 5 ? (cut ? filling : image(25)) : image(21 + step);

  return (
    <>
      <div className="ff-row">
        {t.slice(0, 5).map((s, i) => (
          <span key={s} aria-current={i === step - 1 ? "step" : undefined}>
            {s}
          </span>
        ))}
      </div>
      <h2>
        <ZhText>{t[7]}</ZhText>
      </h2>
      <div className="ff-wrap-stage">
        <motion.div
          key={step + String(cut)}
          className="ff-wrap"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: cinemaEase }}
        >
          {art}
          {step === 3 && (
            <div className="ff-pleats" aria-hidden="true">
              {Array.from({ length: pleats }, (_, i) => (
                <i key={i} style={{ "--i": i, "--n": Math.max(pleats, 1) } as React.CSSProperties} />
              ))}
            </div>
          )}
        </motion.div>
        <div className="ff-wrap-panel">
          {questions.map((q) => (
            <Choice key={q.key} label={q.label} options={q.options} value={values[q.key]} choose={(i) => set(q.key, i)} />
          ))}
          {step === 3 && (
            <fieldset className="ff-wrap-q">
              <legend>จีบขอบด้านหน้ากี่จีบ? แตะเพื่อจีบทีละจีบ</legend>
              <div className="ff-row">
                <button
                  className="ff-paper ff-pleat-btn"
                  disabled={pleats >= 12}
                  onClick={() => {
                    tm.action("pinch");
                    setPleats(pleats + 1);
                  }}
                >
                  จีบ <b>{pleats}</b>
                </button>
                <button className="ff-paper" disabled={!pleats} onClick={() => { tm.change(); setPleats(0); }}>
                  เริ่มจีบใหม่
                </button>
              </div>
              <small>จะไม่จีบเลยก็ได้ กดขอบให้เรียบก็เป็นเกี๊ยวเหมือนกัน</small>
            </fieldset>
          )}
          {step === 5 && !cut && (
            <button
              className="ff-paper ff-cut"
              onClick={() => {
                tm.feedback();
                tm.outcome(outcome);
                setCut(true);
              }}
            >
              ผ่าครึ่งดูข้างใน
            </button>
          )}
          {step === 5 && cut && (
            <div className="ff-wrap-result" role="status">
              <strong>{head}</strong>
              <p>{body}</p>
              <p>
                {choices.fold === 1 ? "ทรงประกบกลาง" : "ทรงพระจันทร์"} ·{" "}
                {choices.pleat ? `จีบ ${choices.pleat} จีบ` : "ขอบเรียบไม่จีบ"} ห่อได้ทั้งสองแบบ
              </p>
            </div>
          )}
        </div>
      </div>
      <div className="ff-row">
        {back && (
          <button className="action secondary" onClick={back}>
            {t[10]}
          </button>
        )}
        <button
          className="action primary"
          disabled={!ready}
          onClick={() => {
            if (step === 3) tm.action("pleat-" + pleats);
            next();
          }}
        >
          {t[9]}
        </button>
      </div>
    </>
  );
}
