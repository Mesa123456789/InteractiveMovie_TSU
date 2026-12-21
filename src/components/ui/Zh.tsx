"use client";

import { say } from "@/lib/zh-audio";
import { pinyinFor } from "@/data/pinyin";

/** Split content strings written as "汉字 · pīnyīn" (the convention in features/final/content.ts). */
export function splitZh(text: string) {
  const [zh, py = ""] = text.split(" · ");
  return { zh: zh.trim(), py: py.trim() };
}

/**
 * Chinese text with Hanyu Pinyin underneath. Tapping plays the line every time.
 * Use `inline` inside another control (a word card, an option) that already plays the audio on click.
 */
export function Zh({ zh, py, inline = false, size = "md", className = "" }: {
  zh: string; py: string; inline?: boolean; size?: "sm" | "md" | "lg"; className?: string;
}) {
  const body = (
    <>
      <span className="zh-han" lang="zh-Hans">{zh}</span>
      <span className="zh-py" lang="zh-Latn-pinyin">{py}</span>
    </>
  );
  if (inline) return <span className={`zh zh-${size} ${className}`.trim()}>{body}</span>;
  return (
    <button type="button" className={`zh zh-${size} zh-tap ${className}`.trim()} onClick={() => say(zh)} aria-label={`ฟังเสียง ${zh} (${py})`}>
      {body}
    </button>
  );
}

/** A "汉字 · pīnyīn" line from content, rendered with Zh. Plain text when there is no Chinese part. */
export function ZhLine({ text, size = "sm" }: { text: string; size?: "sm" | "md" | "lg" }) {
  const { zh, py } = splitZh(text);
  if (!py || !/\p{Script=Han}/u.test(zh)) return <p>{text}</p>;
  return <Zh zh={zh} py={py} size={size} className="zh-line" />;
}

const han = /[\u3400-\u9fff][\u3400-\u9fff，。！？、…]*/g;
const toneless = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/gi, "").toLowerCase();

/**
 * Text that may contain Chinese. Every Chinese run is shown with its pinyin underneath (from data/pinyin) and can be
 * tapped to hear it. Pinyin already written after the run in the source text is absorbed, not shown twice.
 * Pass interactive={false} inside a button that plays the audio itself.
 */
export function ZhText({ children, interactive = true, size = "sm" }: {
  children: string; interactive?: boolean; size?: "sm" | "md" | "lg";
}) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of children.matchAll(han)) {
    const zh = match[0];
    const start = match.index!;
    const py = pinyinFor(zh);
    if (!py) {
      if (process.env.NODE_ENV === "development") console.warn("No pinyin for", zh);
      continue;
    }
    parts.push(children.slice(last, start));
    let end = start + zh.length;
    // Absorb an inline romanisation that repeats the same syllables, e.g. "饺子 jiǎozi".
    const after = /^\s*([A-Za-zÀ-ɏ̀-ͯ'’ ,.!?]+)/.exec(children.slice(end));
    if (after && toneless(after[1]).startsWith(toneless(py)) && toneless(py).length > 0) {
      const target = toneless(py).length;
      let consumed = 0, i = 0;
      const text = after[0];
      while (i < text.length && consumed < target) {
        if (/[a-z]/i.test(toneless(text[i]))) consumed++;
        i++;
      }
      while (i < text.length && /[!?.,]/.test(text[i])) i++;
      end += i;
    }
    parts.push(<Zh key={start} zh={zh} py={py} inline={!interactive} size={size} />);
    last = end;
  }
  parts.push(children.slice(last));
  return <>{parts}</>;
}

/** The Chinese part of a string, for audio. */
export function chineseOf(text: string) {
  return (text.match(han) ?? []).join(" ");
}
