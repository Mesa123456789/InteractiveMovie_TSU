"use client";

import { GoldCorners } from "@/components/ui/GoldCorners";
import { say } from "@/lib/zh-audio";

/**
 * Play Flow stage (Figma 762:2234). Every frame is 1440×810, so screens are placed with the Figma numbers and scaled
 * by one CSS length, --u (app/play-flow.css). `box(x, y, w, h, fontSize)` writes the numbers; the class `pf-at`
 * uses them. On portrait and very short screens the same elements stack in reading order instead.
 */
type Vars = React.CSSProperties & Record<`--${string}`, string | number>;
export function box(x: number, y: number, w?: number, h?: number, fs?: number): React.CSSProperties {
  const v: Vars = { "--x": x, "--y": y };
  if (w !== undefined) v["--w"] = w;
  if (h !== undefined) v["--h"] = h;
  if (fs !== undefined) v["--fs"] = fs;
  return v;
}
/** Same, for elements inside a window: keep writing frame coordinates, the window's own corner is subtracted. */
export const within = (ox: number, oy: number) => (x: number, y: number, w?: number, h?: number, fs?: number) =>
  box(x - ox, y - oy, w, h, fs);

export function Canvas({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={("pf " + className).trim()}>{children}</div>;
}

type Rect = readonly [x: number, y: number, w: number, h: number];
/** Figma "game window": dark wood panel, gold line, gold filigree corners inside. */
export function GameWindow({ at, corners = true, className = "", children, label }: {
  at: Rect; corners?: boolean; className?: string; children: React.ReactNode; label?: string;
}) {
  return (
    <section className={"pf-at pf-win " + className} style={box(...at)} aria-label={label}>
      {corners && <GoldCorners />}
      {children}
    </section>
  );
}

/** Figma "คำใบ้ (Hint Box)": cream box with a short gold accent bar. */
export function Hint({ style, title = "คำใบ้", children, live }: {
  style: React.CSSProperties; title?: string; children: React.ReactNode; live?: boolean;
}) {
  return (
    <aside className="pf-at pf-hint" style={style} role={live ? "status" : undefined}>
      <small>{title}</small>
      <p>{typeof children === "string" ? children.split(" ").map((part, i) => <span key={i} className="pf-phrase">{part} </span>) : children}</p>
    </aside>
  );
}

/** Figma "Audio / Speaker SVG · listen to Chinese". */
export function Speaker({ zh, style, jade, bare, onListen }: {
  zh: string; style: React.CSSProperties; jade?: boolean; /** No icon: an area over the Chinese text. */ bare?: boolean; onListen?: () => void;
}) {
  return (
    <button type="button" className="pf-at pf-speaker" data-jade={jade || undefined} data-bare={bare || undefined} style={style} aria-label={"ฟังเสียง " + zh}
      onClick={(e) => {
        e.stopPropagation();
        if (onListen) onListen();
        else say(zh);
      }} />
  );
}

/** Figma "หมวย" line box: name pill, Chinese, pinyin, Thai, speaker. `y` is the top of the group (pill). */
export function MuayLine({ y, name, zh, py, th, onListen }: {
  y: number; name: string; zh: string; py: string; th: string; onListen?: () => void;
}) {
  const at = within(280, y + 14);
  return (
    <div className="pf-at pf-muay" style={box(280, y + 14, 880, 128)}>
      <b className="pf-at pf-c" style={at(681, y, 78, 28, 14)}>{name}</b>
      <span className="pf-at pf-c pf-zh" lang="zh-Hans" style={at(340, y + 32, 760, undefined, 30)}>{zh}</span>
      <small className="pf-at pf-c pf-py" style={at(340, y + 78, 760, undefined, 15)}>{py}</small>
      <p className="pf-at pf-c" style={at(340, y + 102, 760, undefined, 20)}>{th}</p>
      <Speaker zh={zh} style={at(1094, y + 28, 48, 48)} onListen={onListen} />
    </div>
  );
}

/** Figma "ฟองคำพูดหยก (UI Asset Set)": jade speech bubble. Texts sit at the Figma offsets of the 520×176 art. */
export function JadeBubble({ at, speaker, zh, py, th, onListen, small }: {
  at: Rect; speaker?: string; zh: string; py: string; th: string; onListen?: () => void; small?: boolean;
}) {
  const [, , w] = at;
  return (
    <div className="pf-at pf-bubble" data-small={small || undefined} style={box(...at)}>
      {speaker && <small className="pf-at pf-nowrap" style={box(36, 12, undefined, undefined, 18)}>{speaker}</small>}
      <span className="pf-at pf-zh pf-nowrap" lang="zh-Hans" style={small ? box(32, 11, undefined, undefined, 35) : box(36, 37, undefined, undefined, 37)}>{zh}</span>
      <span className="pf-at pf-py pf-nowrap" style={small ? box(32, 63, undefined, undefined, 19) : box(36, 83, undefined, undefined, 21)}>{py}</span>
      <p className="pf-at pf-nowrap" style={small ? box(32, 91, undefined, undefined, 21) : box(36, 112, undefined, undefined, 23)}>{th}</p>
      <Speaker zh={zh} style={small ? box(395, 12, 48, 48) : box(w - 61, 12, 48, 48)} onListen={onListen} />
    </div>
  );
}

/** Chinese inside a line whose Figma design has no room for pinyin: tap to hear, pinyin in the accessible name. */
export function Tap({ children, py }: { children: string; py?: string }) {
  return (
    <button type="button" className="pf-tap" lang="zh-Hans" title={py} aria-label={"ฟังเสียง " + children + (py ? " " + py : "")}
      onClick={(e) => {
        e.stopPropagation();
        say(children);
      }}>
      {children}
    </button>
  );
}
