"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { cinemaEase } from "@/lib/motion";
import { GoldCorners } from "@/components/ui/GoldCorners";
import { Sparkles } from "@/components/ui/GoldenBloom";
import { chopped, dumpling, emptyWrapper, icon, type DumplingStage } from "@/data/figma-art";
import type { ScreenRecorder } from "./telemetry";

/**
 * Dumpling wrap · "wrap-3" (Figma "Dumpling Minigame v3" 856:3736). Each step is one hand movement on the dough:
 * drag the filling in, drag the edge up, tap the pleats, hold the edge, swipe to cut. Nothing moves on until the
 * movement is done, and a missed drag springs back. Unscored: mission 9 (F03) is the assessed item, so WRAP4 never
 * says in words what an open edge needs.
 *
 * Every gesture also works from the keyboard (Enter / Space). Positions are percentages of the 600×480 art box.
 */
type Point = readonly [number, number];
type StepText = {
  title: string; sub: string; how: string; cue?: string; icon: Parameters<typeof icon>[0];
  waiting: string; done: string; doneTitle?: string; doneSub?: string; next: string; goal: DumplingStage;
};
const steps: StepText[] = [
  {
    title: "วางไส้ลงบนแผ่นแป้ง", sub: "ลากไส้ที่เลือกไปวางบนแผ่นแป้ง", how: "ลากไส้ไปยังจุดเป้าหมาย", icon: "drag",
    waiting: "ยังไม่ได้วางไส้", done: "วางไส้แล้ว", next: "ต่อไป", goal: "filled",
  },
  {
    title: "พับขอบแป้งเข้าหากัน", sub: "แตะขอบด้านล่างแล้วลากขึ้นไปยังตัวรับ", how: "ลากขอบแป้งขึ้นตามลูกศร", cue: "ลากขึ้น ↑", icon: "fold",
    waiting: "ยังไม่พับ", done: "พับสำเร็จ", doneTitle: "พับแป้งสำเร็จ", doneSub: "ไปสู่ขั้นจีบกันต่อ", next: "เริ่มจีบ", goal: "folded",
  },
  {
    title: "จีบขอบแป้งทีละจุด", sub: "แตะจุดที่สว่างตามลำดับให้ครบ", how: "แตะทีละจุด ไม่ต้องลากข้ามจุด", icon: "pinch",
    waiting: "0 / 4 จุด", done: "จีบครบแล้ว", next: "ต่อไป", goal: "sealed",
  },
  {
    title: "ปิดขอบเกี๊ยว", sub: "กดค้างทีละจุดจนวงแสงเต็ม", how: "กดค้างที่จุดบนเกี๊ยว", icon: "hold",
    waiting: "0 / 3 จุด", done: "ครบทุกจุดแล้ว", next: "ตรวจขอบ", goal: "sealed",
  },
  {
    title: "ผ่าดูไส้ข้างใน", sub: "ลากผ่านแนวกึ่งกลางของเกี๊ยวเพื่อดูไส้ที่เลือก", how: "ลากลงตามแนวเส้น", cue: "ลากลง ↓", icon: "drag",
    waiting: "รอผ่าเกี๊ยว", done: "สำเร็จ", doneTitle: "เกี๊ยวของคุณพร้อมแล้ว!", doneSub: "ตรวจผลและเก็บภาพความทรงจำ", next: "ดูผลสูตร", goal: "cut",
  },
];
const pills = ["วางไส้", "พับแป้ง", "จีบ", "ปิดขอบ", "ผ่าดูไส้"];
const pleatPoints: Point[] = [[29.3, 43.3], [42.5, 33.8], [55.7, 33.8], [69, 43.3]];
const sealPoints: Point[] = [[32.8, 40.8], [50, 32], [67.3, 40.8]];
const holdMs = 900;

/* eslint-disable @next/next/no-img-element */

/** The dough at one stage. Mixes without their own picture show the player's real ingredients, never another recipe. */
function Dough({ filling, stage }: { filling: readonly number[]; stage: DumplingStage | "empty" }) {
  const own = stage === "empty" ? undefined : dumpling(filling, stage);
  if (own) return <img className="wrap-art" src={own} alt="" draggable={false} />;
  if (stage === "folded" || stage === "pleated") return <img className="wrap-art" src={dumpling(filling, "sealed")} alt="" draggable={false} />;
  return (
    <>
      <img className="wrap-art" src={emptyWrapper} alt="" draggable={false} />
      {stage !== "empty" && <Pile filling={filling} />}
    </>
  );
}

function Pile({ filling }: { filling: readonly number[] }) {
  return (
    <span className="wrap-pile" data-count={Math.min(filling.length, 9)} style={{ "--n": Math.max(filling.length, 2) } as React.CSSProperties}>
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

export function WrapStep({ step, filling, tm, next, back }: {
  step: number;
  filling: readonly number[];
  tm: ScreenRecorder;
  next: () => void;
  back?: () => void;
}) {
  const t = steps[step - 1];
  const [count, setCount] = useState(0);
  const total = step === 3 ? pleatPoints.length : step === 4 ? sealPoints.length : 1;
  const done = count >= total;
  const target = useRef<HTMLSpanElement>(null);
  const advance = (action: string) => {
    if (done) return;
    tm.action(action);
    setCount(count + 1);
    if (step === 5) {
      tm.feedback();
      tm.outcome("wrapped");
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
    : step === 3 ? (done ? "sealed" : count >= 2 ? "pleated" : "folded")
    : step === 4 ? "sealed"
    : done ? "cut" : "sealed";
  const status = done ? t.done : total > 1 ? `${count} / ${total} จุด` : t.waiting;
  const pointState = (i: number) => (i < count ? "done" : i === count ? "now" : "later");

  return (
    <section className="kit-panel wrap" data-step={step} data-done={done} aria-labelledby="wrap-title">
      <GoldCorners />
      <header>
        <h2 id="wrap-title">{(done && t.doneTitle) || t.title}</h2>
        <p>{(done && t.doneSub) || t.sub}</p>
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
            <Dough filling={filling} stage={stage} />
          </motion.div>
          {!done && step === 1 && (
            <span ref={target} className="wrap-target wrap-target-fill" data-active={!!drag.offset || undefined}>วางไส้ตรงนี้</span>
          )}
          {!done && step === 2 && (
            <>
              <span ref={target} className="wrap-target wrap-target-fold" data-active={!!drag.offset || undefined} />
              <span className="wrap-arrow wrap-arrow-up" aria-hidden="true" />
              <button type="button" className="wrap-point" data-state="now" style={{ ...at([50, 68.8]), ...shift(drag.offset) }}
                aria-label="ลากขอบแป้งขึ้น" {...drag.handlers}>1</button>
            </>
          )}
          {!done && step === 3 && pleatPoints.map((p, i) => (
            <button key={i} type="button" className="wrap-point" data-state={pointState(i)} style={at(p)} disabled={i !== count}
              aria-label={`จีบจุดที่ ${i + 1}`} onClick={() => advance("w3-pinch-" + (i + 1))}>{i < count ? "✓" : i + 1}</button>
          ))}
          {!done && step === 4 && sealPoints.map((_, i) => (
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
          {done && <Sparkles count={12} />}
        </div>
      </div>

      <aside className="wrap-how">
        <h3><img src={icon(t.icon)} alt="" /> วิธีทำ</h3>
        <p>{done ? "ทำขั้นตอนนี้เรียบร้อยแล้ว" : t.how}</p>
        {done ? <span className="wrap-tick" aria-hidden="true">✓</span> : t.cue && <strong>{t.cue}</strong>}
        {!done && step === 1 && (
          <button type="button" className="wrap-fill" style={shift(drag.offset)} data-dragging={!!drag.offset || undefined}
            aria-label="ลากไส้ที่เลือกไปวางบนแผ่นแป้ง" {...drag.handlers}>
            <Pile filling={filling} />
            <small>ไส้ที่เลือกไว้</small>
          </button>
        )}
        {!done && total > 1 && (
          <ul aria-hidden="true">
            {Array.from({ length: total }, (_, i) => <li key={i} data-done={i < count || undefined}>{i < count ? "✓" : i + 1}</li>)}
          </ul>
        )}
      </aside>
      <aside className="wrap-goal">
        <div className="wrap-mini" aria-hidden="true"><Dough filling={filling} stage={t.goal} /></div>
        <div>
          <h3>ผลที่ต้องการ</h3>
          <strong role="status">{status}</strong>
        </div>
      </aside>

      <p className="wrap-foot">{done ? "ทำขั้นตอนนี้เรียบร้อยแล้ว" : "ลงมือทำก่อนจึงจะไปขั้นถัดไปได้"}</p>
      <div className="kit-actions">
        {back && <button className="action kit-dark" onClick={back}>ย้อนกลับ</button>}
        <button className="action primary" disabled={!done} onClick={next}>{t.next}</button>
      </div>
    </section>
  );
}
