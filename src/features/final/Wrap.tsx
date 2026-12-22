"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { cinemaEase } from "@/lib/motion";
import { GoldCorners } from "@/components/ui/GoldCorners";
import { Sparkles } from "@/components/ui/GoldenBloom";
import { chopped, dumpling, emptyWrapper, icon, type DumplingStage } from "@/data/figma-art";
import type { Trip } from "./progress";
import type { ScreenRecorder } from "./telemetry";
import { maxPleats, outcomeText, wrapChoices, wrapOutcome, wrapQuestions, type WrapChoices, type WrapKey } from "./wrap-choices";

/**
 * Dumpling wrap · "wrap-3" (Figma "Dumpling Minigame v3" 856:3736). Each step is one hand movement on the dough:
 * drag the filling in, drag the edge up, tap the pleats, hold the edge, swipe to cut. Nothing moves on until the
 * movement is done, and a missed drag springs back. Before each movement the player makes the same decisions as in
 * "wrap-2" (wrap-choices.ts), recorded with unchanged keys and values; none is called right or wrong before the
 * dumpling is cut. Unscored: mission 9 (F03) is the assessed item, so WRAP4 never
 * says in words what an open edge needs.
 *
 * Every gesture also works from the keyboard (Enter / Space). Positions are percentages of the 600×480 art box.
 */
type Point = readonly [number, number];
type StepText = {
  title: string; sub: string; how: string; cue?: string; icon: Parameters<typeof icon>[0];
  waiting: string; done: string; doneTitle?: string; doneSub?: string; next: string;
};
const steps: StepText[] = [
  {
    title: "วางไส้ลงบนแผ่นแป้ง", sub: "ลากไส้ที่เลือกไปวางบนแผ่นแป้ง", how: "ลากไส้ไปยังจุดเป้าหมาย", icon: "drag",
    waiting: "ยังไม่ได้วางไส้", done: "วางไส้แล้ว", next: "ต่อไป"
  },
  {
    title: "พับขอบแป้งเข้าหากัน", sub: "แตะขอบด้านล่างแล้วลากขึ้นไปยังตัวรับ", how: "ลากขอบแป้งขึ้นตามลูกศร", cue: "ลากขึ้น ↑", icon: "fold",
    waiting: "ยังไม่พับ", done: "พับสำเร็จ", doneTitle: "พับแป้งสำเร็จ", doneSub: "ไปสู่ขั้นจีบกันต่อ", next: "ต่อไป"
  },
  {
    title: "จีบขอบแป้งทีละจุด", sub: "แตะจุดที่สว่าง จะจีบกี่จีบก็ได้", how: "จะไม่จีบเลยก็ได้", icon: "pinch",
    waiting: "ยังไม่จีบ", done: "จีบแล้ว", next: "ต่อไป"
  },
  {
    title: "ปิดขอบเกี๊ยว", sub: "เลือกสิ่งที่จะทำกับขอบ แล้วลงมือทำ", how: "กดค้างทีละจุดจนวงแสงเต็ม", icon: "hold",
    waiting: "0 / 3 จุด", done: "ครบทุกจุดแล้ว", next: "ตรวจขอบ"
  },
  {
    title: "ผ่าดูไส้ข้างใน", sub: "ลากผ่านแนวกึ่งกลางของเกี๊ยวเพื่อดูไส้ที่เลือก", how: "ลากลงตามแนวเส้น", cue: "ลากลง ↓", icon: "drag",
    waiting: "รอผ่าเกี๊ยว", done: "ผ่าแล้ว", next: "ดูผล"
  },
];
const pills = ["วางไส้", "พับแป้ง", "จีบ", "ปิดขอบ", "ผ่าดูไส้"];
const pleatPoints: Point[] = [[29.3, 43.3], [42.5, 33.8], [55.7, 33.8], [69, 43.3]];
const sealPoints: Point[] = [[32.8, 40.8], [50, 32], [67.3, 40.8]];
const holdMs = 900;

/* eslint-disable @next/next/no-img-element */

/** The dough at one stage. Mixes without their own picture show the player's real ingredients, never another recipe. */
function Dough({ filling, stage, choices = {} }: { filling: readonly number[]; stage: DumplingStage | "empty"; choices?: WrapChoices }) {
  // The Figma picture shows one spoon in the middle. Any other amount or place is drawn from the wrapper and the pile.
  const plain = (choices.amount ?? 1) === 1 && !choices.place;
  const own = stage === "empty" || (stage === "filled" && !plain) ? undefined : dumpling(filling, stage);
  if (own) return <img className="wrap-art" src={own} alt="" draggable={false} />;
  if (stage === "folded" || stage === "pleated") return <img className="wrap-art" src={dumpling(filling, "sealed")} alt="" draggable={false} />;
  return (
    <>
      <img className="wrap-art" src={emptyWrapper} alt="" draggable={false} />
      {stage !== "empty" && <Pile filling={filling} choices={stage === "filled" ? choices : undefined} />}
    </>
  );
}

function Pile({ filling, choices }: { filling: readonly number[]; choices?: WrapChoices }) {
  return (
    <span className="wrap-pile" data-amount={choices?.amount} data-place={choices?.place} data-count={Math.min(filling.length, 9)} style={{ "--n": Math.max(filling.length, 2) } as React.CSSProperties}>
      {filling.map((v) => <img key={v} src={chopped[v]} alt="" draggable={false} />)}
    </span>
  );
}

/**
 * A handle the player drags onto a target. `hit` decides from the pointer position when it is released.
 * Letting go anywhere else springs it back.
 */
function useDrag(hit: (x: number, y: number) => boolean, success: () => void, miss: () => void) {
  const [offset, setOffset] = useState<Point | null>(null);
  const from = useRef<Point | null>(null);
  const stop = () => {
    from.current = null;
    setOffset(null);
  };
  return {
    offset,
    handlers: {
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = [e.clientX, e.clientY];
        setOffset([0, 0]);
      },
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
        if (from.current) setOffset([e.clientX - from.current[0], e.clientY - from.current[1]]);
      },
      onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
        if (!from.current) return;
        const moved = Math.hypot(e.clientX - from.current[0], e.clientY - from.current[1]) > 8;
        stop();
        if (hit(e.clientX, e.clientY)) success();
        else if (moved) miss();
      },
      onPointerCancel: stop,
      onKeyDown: (e: React.KeyboardEvent) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          success();
        }
      },
    },
  };
}
const inside = (el: HTMLElement | null, x: number, y: number, slack = 24) => {
  const r = el?.getBoundingClientRect();
  return !!r && x >= r.left - slack && x <= r.right + slack && y >= r.top - slack && y <= r.bottom + slack;
};
const at = ([x, y]: Point): React.CSSProperties => ({ left: x + "%", top: y + "%" });
const shift = (o: Point | null): React.CSSProperties => (o ? { transform: `translate(${o[0]}px, ${o[1]}px)` } : {});

/** One edge point that fills while held; letting go early lets it drain. */
function HoldPoint({ index, state, done }: { index: number; state: "done" | "now" | "later"; done: () => void }) {
  const [held, hold] = useState(false);
  const [progress, setProgress] = useState(0);
  const finish = useRef(done);
  useEffect(() => {
    finish.current = done;
  });
  useEffect(() => {
    if (!held || state !== "now") return;
    let frame = 0;
    const began = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - began) / holdMs);
      setProgress(p);
      if (p < 1) frame = requestAnimationFrame(tick);
      else {
        hold(false);
        finish.current();
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [held, state]);
  const release = () => {
    hold(false);
    if (state === "now") setProgress(0);
  };
  return (
    <button
      type="button"
      className="wrap-point"
      data-state={state}
      data-held={held || undefined}
      style={{ ...at(sealPoints[index]), "--p": state === "done" ? 1 : progress } as React.CSSProperties}
      disabled={state !== "now"}
      aria-label={`กดค้างจุดที่ ${index + 1}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        hold(true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          hold(true);
        }
      }}
      onKeyUp={release}
      onBlur={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      {state === "done" ? "✓" : index + 1}
    </button>
  );
}

/** One decision. Nothing marks an option as right or wrong. */
function Choice({ label, options, value, disabled, choose }: {
  label: string; options: readonly string[]; value?: number; disabled: boolean; choose: (i: number) => void;
}) {
  return (
    <fieldset className="wrap-choice" disabled={disabled}>
      <legend>{label}</legend>
      <div role="radiogroup" aria-label={label}>
        {options.map((o, i) => (
          <button key={o} type="button" role="radio" aria-checked={value === i} onClick={() => choose(i)}>{o}</button>
        ))}
      </div>
    </fieldset>
  );
}

export function WrapStep({ step, trip, filling, tm, next }: {
  step: number;
  trip: Trip;
  filling: readonly number[];
  tm: ScreenRecorder;
  next: () => void;
}) {
  const t = steps[step - 1];
  const [count, setCount] = useState(0);
  const [values, setValues] = useState<WrapChoices>({});
  const questions = wrapQuestions[step as keyof typeof wrapQuestions] ?? [];
  const ready = questions.every((q) => values[q.key] !== undefined);
  const saved = wrapChoices(trip);
  // A step that is played again starts undecided, so the old answer of this same step is not shown.
  const choices: WrapChoices = step === 1 ? values : step === 4 ? { ...saved, seal: values.seal } : saved;
  const leftOpen = step >= 4 && choices.seal === 2;
  const total = step === 3 ? maxPleats : step === 4 ? sealPoints.length : 1;
  const done = (step === 4 && leftOpen) || count >= total;
  const canLeave = done || step === 3;
  const set = (key: WrapKey, i: number) => {
    if (values[key] === i) return;
    if (values[key] !== undefined) {
      tm.change();
      setCount(0);
    }
    tm.action(key + "-" + i);
    setValues({ ...values, [key]: i });
  };
  const outcome = wrapOutcome(saved);
  const [head, body] = outcomeText[outcome];
  const target = useRef<HTMLSpanElement>(null);
  const advance = (action: string) => {
    if (done || !ready) return;
    tm.action(action);
    setCount(count + 1);
    if (step === 5) {
      tm.feedback();
      tm.outcome(outcome);
    }
  };
  const drag = useDrag(
    (x, y) => inside(target.current, x, y),
    () => advance(["w3-fill", "w3-fold", "", "", "w3-cut"][step - 1]),
    () => tm.action("w3-miss"),
  );
  const stage: DumplingStage | "empty" =
    step === 1 ? (done ? "filled" : "empty")
    : step === 2 ? (done ? "folded" : "filled")
    : step === 3 ? (count >= pleatPoints.length ? "sealed" : count >= 2 ? "pleated" : "folded")
    : step === 5 && done ? "cut" : leftOpen ? "pleated" : "sealed";
  const status = step === 3 ? (count ? `${count} จีบ` : t.waiting)
    : step === 4 && leftOpen ? "ปล่อยขอบไว้"
    : done ? t.done : !ready ? "เลือกก่อนลงมือทำ" : total > 1 ? `${count} / ${total} จุด` : t.waiting;
  const pointState = (i: number) => (i < count ? "done" : i === count ? "now" : "later");

  return (
    <section className="kit-panel wrap" data-step={step} data-done={done} aria-labelledby="wrap-title">
      <GoldCorners />
      <header>
        <h2 id="wrap-title">{step === 5 && done ? head : (done && t.doneTitle) || t.title}</h2>
        <p>{step === 5 && done ? body : (done && t.doneSub) || t.sub}</p>
      </header>
      <ol className="wrap-steps">
        {pills.map((label, i) => (
          <li key={label} aria-current={i === step - 1 ? "step" : undefined} data-done={i < step - 1 || undefined}>
            {i < step - 1 ? "✓ " : i + 1 + ". "}{label}
          </li>
        ))}
      </ol>

      <div className="wrap-surface">
        <div className="wrap-box">
          <span className="wrap-shadow" aria-hidden="true" />
          <motion.div
            key={stage}
            className="wrap-dough"
            role="img"
            aria-label={"เกี๊ยว · " + status}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: cinemaEase }}
          >
            <Dough filling={filling} stage={stage} choices={choices} />
          </motion.div>
          {!done && ready && step === 1 && (
            <span ref={target} className="wrap-target wrap-target-fill" data-place={values.place} data-active={!!drag.offset || undefined}>วางไส้ตรงนี้</span>
          )}
          {!done && ready && step === 1 && (
            <span className="wrap-arrow wrap-arrow-in" aria-hidden="true" />
          )}
          {!done && ready && step === 2 && (
            <>
              <span ref={target} className="wrap-target wrap-target-fold" data-fold={values.fold} data-active={!!drag.offset || undefined} />
              <span className="wrap-arrow wrap-arrow-up" aria-hidden="true" />
              <button type="button" className="wrap-point" data-state="now" style={{ ...at([50, 68.8]), ...shift(drag.offset) }}
                aria-label="ลากขอบแป้งขึ้น" {...drag.handlers}>1</button>
              <span className="wrap-touch" aria-hidden="true">แตะแล้วลาก</span>
            </>
          )}
          {step === 3 && count < pleatPoints.length && pleatPoints.map((p, i) => (
            <button key={i} type="button" className="wrap-point" data-state={pointState(i)} style={at(p)} disabled={i !== count}
              aria-label={`จีบจุดที่ ${i + 1}`} onClick={() => advance("pinch")}>{i < count ? "✓" : i + 1}</button>
          ))}
          {!done && ready && step === 4 && sealPoints.map((_, i) => (
            <HoldPoint key={i} index={i} state={pointState(i)} done={() => advance("w3-seal-" + (i + 1))} />
          ))}
          {!done && step === 5 && (
            <>
              <span className="wrap-arrow wrap-arrow-down" aria-hidden="true" />
              <span ref={target} className="wrap-target wrap-target-cut" data-active={!!drag.offset || undefined} />
              <button type="button" className="wrap-point" data-state="now" style={{ ...at([50, 21.7]), ...shift(drag.offset) }}
                aria-label="ลากลงเพื่อผ่าเกี๊ยว" {...drag.handlers}>1</button>
            </>
          )}
          {ready && step === 4 && !leftOpen && (
            <span className="wrap-bar" aria-hidden="true"><i style={{ width: (count / total) * 100 + "%" }} /></span>
          )}
          {done && <Sparkles count={12} />}
        </div>
      </div>

      <aside className="wrap-how">
        <h3><img src={icon(t.icon)} alt="" /> วิธีทำ</h3>
        {questions.map((q) => (
          <Choice key={q.key} label={q.label} options={q.options} value={values[q.key]} disabled={done && !leftOpen}
            choose={(i) => set(q.key, i)} />
        ))}
        {ready && !leftOpen && <p>{done ? "ทำขั้นตอนนี้เรียบร้อยแล้ว" : t.how}</p>}
        {step === 3 && (
          <div className="wrap-pleats">
            <button type="button" className="ff-paper" disabled={done} onClick={() => advance("pinch")}>จีบ <b>{count}</b></button>
            <button type="button" className="ff-paper" disabled={!count} onClick={() => { tm.change(); setCount(0); }}>เริ่มจีบใหม่</button>
          </div>
        )}
        {step === 5 && (done ? <span className="wrap-tick" aria-hidden="true">✓</span> : <strong>{t.cue}</strong>)}
        {step === 2 && ready && !done && <strong>{t.cue}</strong>}
        {(step === 2 || step === 5) && ready && !done && <p className="wrap-release">ปล่อยเมื่อถึงเป้าหมาย</p>}
        {!done && ready && step === 1 && (
          <button type="button" className="wrap-fill" data-amount={values.amount} style={shift(drag.offset)} data-dragging={!!drag.offset || undefined}
            aria-label="ลากไส้ที่เลือกไปวางบนแผ่นแป้ง" {...drag.handlers}>
            <Pile filling={filling} />
            <small>ไส้ที่เลือกไว้</small>
          </button>
        )}
        {!done && ready && step === 4 && (
          <ul aria-hidden="true">
            {Array.from({ length: total }, (_, i) => <li key={i} data-done={i < count || undefined}>{i < count ? "✓" : i + 1}</li>)}
          </ul>
        )}
      </aside>
      <aside className="wrap-goal">
        {/* Figma shows the wanted result here. It would point at one answer, so this shows the player's own dumpling. */}
        <div className="wrap-mini" aria-hidden="true"><Dough filling={filling} stage={stage} choices={choices} /></div>
        <div>
          <h3>เกี๊ยวของคุณ</h3>
          <strong role="status">{status}</strong>
        </div>
      </aside>

      <p className="wrap-foot">{canLeave ? "ไปขั้นถัดไปได้แล้ว" : ready ? "ลงมือทำก่อนจึงจะไปขั้นถัดไปได้" : "เลือกก่อน แล้วลงมือทำ"}</p>
      <div className="kit-actions">
        <button className="action primary" disabled={!canLeave} onClick={() => {
          if (step === 3) tm.action("pleat-" + count);
          next();
        }}>{t.next}</button>
      </div>
    </section>
  );
}
