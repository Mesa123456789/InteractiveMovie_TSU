import { nodes } from "@/data/scenes";
import type { SequenceId, Shot } from "@/types/movie";

/**
 * Which part of the real story plays on each film screen of the journey.
 * Source: the "จุดคลิป" notes on each screen of the Figma "Assessment Play Journey" section
 * (e.g. P1 "เล่นช่วงเกริ่นจนถึง C1", WANG_PRE "เริ่มคลิปสถานที่ → หยุดตรงเหตุการณ์ก่อนเข้า").
 * Timecodes are not fixed yet ("ผูก timecode จากวิดีโอจริงก่อนพัฒนา"), so _PRE/_CONT split a
 * place's shots in half until the edited video supplies real stop points.
 */
const shots = (id: SequenceId) => (nodes[id] as Extract<(typeof nodes)[SequenceId], { type: "sequence" }>).shots;
const half = (list: readonly Shot[], part: 0 | 1) => {
  const cut = Math.ceil(list.length / 2);
  return part ? list.slice(cut) : list.slice(0, cut);
};
const scene = (id: SequenceId, screenplay: string, from: number, to = Infinity) =>
  shots(id).filter((s) => s.screenplayScene === screenplay).slice(from, to);

const shichahaiWalk = scene("shared", "SC05", 0, 3);

export const clips: Record<string, () => readonly Shot[]> = {
  P1: () => [...shots("s1"), ...shots("s1b"), ...shots("s2")],
  P1A: () => shots("s3a"),
  P1B: () => shots("s3b"),
  P2: () => shots("temple"),
  P2_CONT: () => shots("s4"),
  WANG_PRE: () => half(shots("s5a"), 0),
  WANG_CONT: () => half(shots("s5a"), 1),
  SUMMER_PRE: () => half(shots("s5b"), 0),
  SUMMER_CONT: () => half(shots("s5b"), 1),
  NANLUO_PRE: () => half(shots("s6a"), 0),
  NANLUO_CONT: () => half(shots("s6a"), 1),
  TSINGHUA_PRE: () => half(shots("s6b"), 0),
  TSINGHUA_CONT: () => half(shots("s6b"), 1),
  SHICHAHAI_PRE: () => half(shichahaiWalk, 0),
  SHICHAHAI_CONT: () => half(shichahaiWalk, 1),
  P3: () => [...scene("shared", "SC05", 3), ...scene("shared", "SC06", 0)],
  P4: () => shots("s7"),
};

/**
 * P1 carries two home episodes: EP1 "คิดถึงบ้าน" (s1, s1b) and EP2 "คำแรกที่เปิดใจ" (s2).
 * An episode replay plays only its own part; the saved journey plays the whole clip.
 */
export function clipFor(screen: string, episode?: number): readonly Shot[] {
  if (screen === "P1" && episode === 1) return [...shots("s1"), ...shots("s1b")];
  if (screen === "P1" && episode === 2) return shots("s2");
  return clips[screen]?.() ?? [];
}
