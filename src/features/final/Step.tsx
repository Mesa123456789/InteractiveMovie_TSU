"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { copy, questions, screens } from "./content";
import { missions, type Trip } from "./progress";
import { speak } from "./Film";
import { StoryClip } from "./StoryClip";
import { clipFor } from "./clips";
import { WrapStep } from "./Wrap";
import { TutorialScreen, tutorials } from "./Tutorial";
import { GoldCorners } from "@/components/ui/GoldCorners";
import { chopped, dumpling, icon, sceneArt } from "@/data/figma-art";
import { WordOrder } from "./WordOrder";
import { PrayerWheel, WishTags, wishArt } from "./Temple";
import { ZhText, chineseOf } from "@/components/ui/Zh";
import { pinyinFor } from "@/data/pinyin";
import { AnswerCard } from "@/components/ui/AnswerCard";
import { GoldenBloom } from "@/components/ui/GoldenBloom";
import { useScreenTelemetry } from "./telemetry";
import { ShareCard } from "./Card";
import { CompletionScreen } from "@/components/ui/CompletionScreen";
import { CardReveal } from "./StampReward";
import { TravelerCard, TravelerCardBack, partTitles } from "@/components/traveler/TravelerCard";
import { TitleReward } from "@/components/traveler/TitleReward";
import { TitleToken } from "@/components/traveler/TitleToken";
import { Canvas, GameWindow, Hint, JadeBubble, MuayLine, Speaker, Tap, box, within } from "./Stage";
import type { EpisodeId } from "@/types/movie";

export const places = ["WANG", "SUMMER", "NANLUO", "TSINGHUA", "SHICHAHAI"] as const;
const language = [
  [1, 3],
  [1, 3, 0],
  [1, 3, 0],
  [1, 3, 0],
  [1, 3],
];
const hints = [
  "เริ่มด้วยผู้ที่เรากำลังทัก แล้วตามด้วยคำทักทาย",
  "ชี้ของ → บอกว่าเอา → จำนวนและลักษณนาม",
  "สองแท่งใช้ 两根 liǎng gēn",
  "ใคร → ต้องการ → อาหารอะไร",
  "คำขอบคุณ → ผู้ที่เราขอบคุณ",
];
// Completion is written once. Revisiting POST10 can never move the original completion time.
function finished() {
  const completedAt = new Date().toISOString();
  return { completed: completedAt.slice(0, 10), completedAt };
}
export const path = (i: number) => (i === 35 ? chopped[8] : "/final/" + i + ".webp");
const hasHan = (s: string) => /\p{Script=Han}/u.test(s);
/** Any copy line that may contain Chinese: pinyin under every run, tap to hear. */
const zt = (s: string) => <ZhText>{s}</ZhText>;
/** One-line titles where Figma sets the Chinese inline without pinyin: still tappable, pinyin in its name. */
function inline(text: string) {
  return text.split(/(\p{Script=Han}[\p{Script=Han}，。！？、…]*)/u).map((part, i) =>
    hasHan(part) ? <Tap key={i} py={pinyinFor(part)}>{part}</Tap> : part,
  );
}

/** Break lines at the spaces of the text, as the frames do, before breaking inside a phrase. */
const phrases = (text: string) => text.split(" ").map((part, i) => <span key={i} className="pf-phrase">{inline(part)} </span>);

/** Film still behind each screen (Figma frames, bottom image layer). Index into public/final. */
function background(id: Trip["screen"], visited: Trip["tickets"] = []) {
  // C3 opens over the place the player has just left.
  if (id === "C3") return visited.includes("WANG") ? 10 : 11;
  const place = places.findIndex((p) => id.startsWith(p + "_"));
  if (place >= 0) return place + 10;
  if (id === "P1B") return 7;
  if (id === "P3") return 15;
  if (["K_LANG", "K5", "K_SOC", "ST2", "V01", "V02", "T03", "E1", "E2", "E3", "P2", "P2_CONT", "E5", "C2"].includes(id)) return 2;
  if (["P1A", "ST1", "T01", "D1", "T02", "L01", "L02", "L03", "D5", "L04", "L05"].includes(id)) return 3;
  if (/^(ST3|G\d|T04|F0[12]|WRAP\d|G2_FREE)$/.test(id)) return 18;
  if (/^(P4|R5|POST\d+)$/.test(id)) return 20;
  return 0;
}
/** Dimming over the still, measured per Figma frame family. */
function shade(id: Trip["screen"]) {
  if (/^(ST|C\d|V0)/.test(id)) return "linear-gradient(#140e0a40, #140e0ab8 62%, #140e0af2)";
  if (/^(D1|L\d)/.test(id)) return "linear-gradient(#140e0a4d, #140e0a99 45%, #140e0af2)";
  if (/^(D5|E5|G6)$/.test(id)) return "#0a0705cc";
  if (/^(E1|E2)$/.test(id)) return "linear-gradient(#140e0a26, #140e0a73 60%, #140e0af2)";
  if (/^(K_LANG|K5|K_SOC)$/.test(id)) return "radial-gradient(ellipse 20% 24% at 50% 20%, #ffe29a59, transparent), radial-gradient(ellipse 42% 42% at 50% 18%, #b3753f59, transparent), linear-gradient(#140e0aa6, #140e0ad9 50%, #140e0af2)";
  if (id.endsWith("_K")) return "linear-gradient(#140e0a4d, #140e0a73 55%, #140e0af2)";
  if (id.endsWith("_TICKET")) return "radial-gradient(ellipse 60% 60% at 50% 45%, #140e0a8c, transparent), linear-gradient(#140e0ac7, #140e0ab3 50%, #140e0ad1)";
  if (/^(G1|G4|F0[12]|G2_FREE)$/.test(id)) return "linear-gradient(#140e0a99, #140e0acc)";
  if (id === "POST_START") return "#140e0ac7";
  if (/^(PRE|POST\d|REVIEW)/.test(id) || id === "F03") return "#140e0ad6";
  return "linear-gradient(#140e0a99, #140e0ae0)";
}

function shuffle<T>(items: T[]) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
/** "一根 yì gēn" → { zh: "一根", py: "yì gēn" } */
function splitWord(text: string) {
  const at = text.search(/[A-Za-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/);
  return at < 0 ? { zh: text, py: "" } : { zh: text.slice(0, at).trim(), py: text.slice(at).trim() };
}

/** Where the chopped ingredients lie on the plate (Figma F02 / G2_FREE for two and three; the rest continue the grid). */
function plateSpots(count: number) {
  if (count === 1) return [[635, 275, 170, 136]];
  if (count <= 3) return [[560, 230, 170, 136], [710, 230, 170, 136], [635, 340, 170, 136]];
  return Array.from({ length: count }, (_, i) => [555 + (i % 3) * 110, 215 + Math.floor(i / 3) * 88, 110, 88]);
}

/** Figma P3 "call card" (764:4383): mother is calling. The round button says the Chinese line. */
function CallCard() {
  return (
    <aside className="pf-call" aria-label="แม่ สายเรียกเข้า">
      <i lang="zh-Hans" aria-hidden="true">妈</i>
      <p>
        <b>แม่ · สายเรียกเข้า</b>
        <span lang="zh-Hans" title="māma · láidiàn">妈妈 · 来电</span>
      </p>
      <button type="button" aria-label="ฟังเสียง 妈妈 来电 māma láidiàn" onClick={() => speak("妈妈，来电")}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 5h18v12h-9l-4 4v-4H3zM8 11h8" />
        </svg>
      </button>
    </aside>
  );
}

type Props = {
  trip: Trip;
  update: (patch: Partial<Trip>) => void;
  name: string;
  playerId: string;
  /** Set while replaying one episode (picks that episode's part of a shared film). */
  episode?: EpisodeId;
  wish: string;
  write: (text: string) => void;
};
export function Step({ trip, update, name, playerId, episode, wish, write }: Props) {
  const id = trip.screen;
  const n = screens.indexOf(id);
  const t = copy[id];
  const [picked, pick] = useState<number[]>([]);
  const [hint, show] = useState(false);
  const [wrong, retry] = useState(false);
  const [privateWish, hide] = useState(true);
  const [solved, setSolved] = useState(false);
  const [titled, setTitled] = useState(false);
  // Word cards are dealt in a fresh random order each time a language screen opens (indexes stay original).
  const [deal] = useState(() => shuffle([0, 1, 2, 3, 4]));
  const one = picked[0];
  const tm = useScreenTelemetry(id);
  // Every save carries this screen's research record (telemetry.ts).
  const save = (patch: Partial<Trip>) => update(tm.withTelemetry(trip, patch));
  const next = (screen: Trip["screen"] = screens[n + 1], patch: Partial<Trip> = {}) => save({ ...patch, screen });
  /** Play a Chinese line and count it. key: stable item id, e.g. "w3", "opt1", "sentence". */
  const listen = (text: string, key: string) => {
    if (!text) return;
    speak(text);
    tm.audio(key);
  };
  /** Single choice: count a change when another option replaces the current one. */
  const choose = (i: number) => {
    if (one !== undefined && one !== i) tm.change();
    tm.pick(i);
    pick([i]);
  };
  const action = (label: string, style: React.CSSProperties, run = () => next(), disabled = false) => (
    <button className="action primary pf-at pf-btn" style={style} disabled={disabled} onClick={run}>
      {label}
    </button>
  );
  const toggle = (i: number) => {
    if (picked.includes(i)) {
      tm.change();
      pick(picked.filter((x) => x !== i));
    } else {
      tm.pick(i);
      pick([...picked, i]);
    }
  };
  const image = (i: number, style?: React.CSSProperties, className = "") => (
    <span className={("ff-image pf-at " + className).trim()} style={{ backgroundImage: "url(" + path(i) + ")", ...style }} />
  );
  const mission = missions.find((m) => m === id);
  const prior = mission && trip.results[mission];
  function check(correct: boolean, answer = picked) {
    if (!mission) return;
    const result = {
      attempts: (prior?.attempts ?? 0) + 1,
      firstAttempt: prior?.firstAttempt ?? answer,
      hintUsed: !!prior?.hintUsed || hint || !correct,
      passed: correct,
    };
    const patch = { results: { ...trip.results, [mission]: result } };
    tm.submit(answer);
    if (correct) next(id === "L03" ? "D5" : screens[n + 1], patch);
    else {
      tm.feedback();
      save(patch);
      show(true);
      retry(true);
    }
  }
  /** Opening a hint is recorded for missions (hintUsed) and for the behaviour log. */
  function openHint() {
    show(true);
    tm.feedback();
    if (mission) save({ results: { ...trip.results, [mission]: { attempts: 0, passed: false, ...prior, hintUsed: true } } });
  }
  function tryAgain() {
    if (id === "F03") return next("WRAP4");
    pick([]);
    retry(false);
  }
  /** Figma D3 toast at the top of the frame. */
  const toast = (text = "เกือบแล้ว!", place = box(540, 40, 360, 56, 18)) => (
    <p className="pf-at pf-toast" role="alert" style={place}>
      <span aria-hidden="true">!</span>
      {text}
    </p>
  );
  const hintButton = (style: React.CSSProperties) => (
    <button type="button" className="pf-at pf-hintbtn" style={style} onClick={openHint}>
      <i aria-hidden="true" />
      คำใบ้
    </button>
  );
  const kicker = (text: string) => <p className="pf-at pf-c pf-kicker" style={box(0, 64, 1440, undefined, 20)}>{text}</p>;

  const movie = /^P[1-4]|_PRE$|_CONT$/.test(id);
  // The three stamps: 言 after ordering, 愿 after the wish, 味 after wrapping. Two sides, no frame (Mesa, 22 Dec 2026).
  // Display only: the stamps are derived from the saved missions, so a replay never adds one.
  const badge = ["D5", "E5", "G6"].indexOf(id);
  // Each of these parts gives its title first (Mesa, 24 Dec 2026), then the card with the stamp and the title on it.
  const award = badge >= 0 && !titled;
  const reward = award || ["S5", "S6", "R5", "X2", "G5", "RESULT"].includes(id);

  function quiz() {
    const review = id.startsWith("REVIEW"),
      post = id.startsWith("POST"),
      edge = id === "F03";
    const i = edge ? 7 : parseInt(id.replace(/\D/g, "")) - 1;
    const q = questions[i];
    const label = review ? "คำตอบและเหตุผล" : post ? "ลองนำทางเอง" : "ก่อนเดินทาง";
    const at = within(88, 10);
    const top = review ? { head: 18, dots: 65, question: 122, answers: 266 } : { head: 32, dots: 77, question: 150, answers: 234 };
    // REVIEW shows only the right answer (Figma), PRE / POST / F03 all four.
    const shownAnswers = review ? [q.correct] : post ? q.post : [0, 1, 2, 3];
    return (
      <section className="pf-at pf-win pf-quiz ff-quiz" style={box(88, 10, 1264, 790)}>
        <GoldCorners />
        <p className="pf-at pf-c pf-quiz-head" style={at(88, top.head, 1264, undefined, 22)}>{edge ? t[11] : label + " · ข้อ " + (i + 1) + " / 10"}</p>
        {!edge && (
          <div className="pf-at pf-dots" style={at(480, top.dots, 462, 30, 15)}>
            {questions.map((_, j) => (
              <span key={j} data-on={j <= i} aria-current={j === i ? "step" : undefined}>
                {j + 1}
              </span>
            ))}
          </div>
        )}
        <h2 className="pf-at pf-c" style={at(170, top.question, 1100, undefined, 31)}>
          <ZhText>{q.prompt}</ZhText>
        </h2>
        <div className="pf-at pf-answers" style={at(260, top.answers, 920, undefined, 24)}>
          {shownAnswers.map((j, k) => {
            // Before answering show only the Chinese and its pinyin; the Thai meaning is part of the answer.
            const [shown, meaning] = q.choices[j].split(" — ");
            const zh = chineseOf(shown);
            return (
              <AnswerCard
                key={j}
                index={k + 1}
                text={shown}
                meaning={review ? meaning : undefined}
                selected={!review && one === j}
                disabled={review || wrong}
                onSelect={() => {
                  if (zh) listen(zh, "opt" + j);
                  choose(j);
                }}
              />
            );
          })}
        </div>
        {review && (
          <p className="pf-at pf-c pf-reason" style={at(170, 376, 1100, undefined, 26)}>
            <ZhText>{q.reason}</ZhText>
          </p>
        )}
        {edge && wrong && toast(undefined, at(540, 84, 360, 56, 18))}
        {edge && wrong && (
          <Hint live style={at(260, 578, 920, 62)}>{q.reason}</Hint>
        )}
        {edge && wrong
          ? action("ลองใหม่", at(620, 662, 200, 56), tryAgain)
          : action(
              edge ? t[10] : review ? (i === 9 ? "เปิดบัตร" : "ข้อต่อไป") : i === 9 ? "ส่งคำตอบ" : "ถัดไป",
              at(620, review ? 677 : 649, 200, 56),
              () => {
                if (edge) check(one === q.correct);
                else if (review) next();
                else
                  next(
                    screens[n + 1],
                    post
                      ? {
                          post: [...trip.post, one],
                          ...(i === 9 && !trip.completed ? finished() : {}),
                        }
                      : { pre: [...trip.pre, one] },
                  );
              },
              !review && one === undefined,
            )}
      </section>
    );
  }

  function choiceScreen() {
    const routes = {
      C1: ["P1A", "P1B"],
      C2: ["WANG_PRE", "SUMMER_PRE"],
      C3: ["NANLUO_PRE", "TSINGHUA_PRE"],
    } as const;
    const pics = { C1: [3, 7], C2: [10, 11], C3: [12, 13], V01: [2, 2], V02: [2, 2] };
    const choice = id as keyof typeof routes;
    const reason = mission && wrong ? questions[id === "V01" ? 8 : 9].reason : "";
    return (
      <>
        <h2 className="pf-at pf-c" style={box(120, 110, 1200, undefined, mission ? 31 : 40)}>{phrases(t[1])}</h2>
        <div className="pf-flat ff-choice">
          {[0, 1].map((i) => {
            const zh = t[2 + 3 * i];
            const chosen = one === i;
            const th = t[4 + 3 * i];
            return (
              <div key={i} className="pf-at pf-keep pf-choice" style={box(i ? 740 : 250, 200, 450, 380)}>
                <button
                  className="ff-paper"
                  disabled={wrong || one !== undefined}
                  aria-pressed={chosen}
                  onClick={() => {
                    listen(zh, "opt" + i);
                    choose(i);
                    // The selected frame (jade line and check) is seen before the story moves on.
                    window.setTimeout(() => {
                      if (mission) check(i === 0, [i]);
                      else if (id === "C1") next(routes.C1[i], { breakfast: routes.C1[i] });
                      else next(routes[choice][i]);
                    }, 420);
                  }}
                >
                  {image(pics[id as keyof typeof pics][i], box(14, 14, 422, 220))}
                  <span className="pf-at pf-c pf-zh" lang="zh-Hans" style={box(14, 246, 422, undefined, 30)}>{zh}</span>
                  <span className="pf-at pf-c pf-py" style={box(14, 296, 422, undefined, 16)}>{t[3 + 3 * i]}</span>
                  <b className="pf-at pf-c" style={box(14, 322, 422, undefined, mission ? 22 : 20)}>{th}</b>
                </button>
                <GoldCorners />
                {chosen && <span className="pf-at pf-check" aria-hidden="true" style={box(400, -10, 36, 36)}><Check /></span>}
                {/* V01 / V02 have no speaker icon in Figma: there the Chinese line itself is the listen button. */}
                <Speaker jade bare={!!mission} zh={zh} style={mission ? box(115, 244, 220, 74) : box(392, 248, 40, 40)} onListen={() => listen(zh, "opt" + i)} />
              </div>
            );
          })}
        </div>
        {wrong ? (
          <>
            {toast()}
            <Hint live style={box(250, 606, 660, 92)}>{reason}</Hint>
            {action("ลองใหม่", box(960, 624, 200, 56), tryAgain)}
          </>
        ) : (
          <>
            {/* C1–C3 only. Figma draws this bar at 62%; here it is the player's real place in the journey. */}
            {!mission && <div className="pf-at pf-bar" aria-hidden="true" style={box(460, 630, 520, 20)}>
              <span style={{ width: (n / (screens.length - 1)) * 100 + "%" }} />
            </div>}
            {mission && <p className="pf-at pf-c pf-note" style={box(120, 680, 1200, undefined, 23)}>{phrases(t[8])}</p>}
          </>
        )}
      </>
    );
  }

  function practice() {
    const at = within(200, 300);
    return (
      <>
        <JadeBubble at={[848, 24, 520, 176]} speaker={t[13]} zh={t[1]} py={t[2]} th={t[3]} onListen={() => listen(t[1], "ask")} />
        <GameWindow at={[200, 300, 1040, 480]}>
          <h2 className="pf-at pf-nowrap pf-prompt" style={at(250, 330, undefined, undefined, 26)}>{t[4]}</h2>
          <i className="pf-at pf-icon" aria-hidden="true" style={{ ...at(540, 331, 35, 35), "--icon": `url(${icon("tap")})` } as React.CSSProperties} />
          <span className="pf-at pf-c pf-count" style={at(1060, 334, 120, 36, 15)}>{t[5]}</span>
          <div className="pf-flat pf-tiles">
            {[0, 1, 2].map((j) => {
              const word = splitWord(t[7 + j * 2]);
              return (
                <button
                  key={j}
                  className="ff-paper pf-at pf-keep pf-tile"
                  style={at(290 + j * 300, 384, 218, 255)}
                  data-word={j}
                  aria-pressed={picked.includes(j)}
                  onClick={() => {
                    listen(word.zh, "w" + j);
                    choose(j);
                  }}
                >
                  <span className="pf-at ff-image" style={{ ...box(23, 22, 172, 146), backgroundImage: `url(/figma/food/youtiao-${j + 1}.webp)` }} />
                  <b className="pf-at pf-c" style={box(10, 172, 198, undefined, 20.8)}>{t[6 + j * 2]}</b>
                  <span className="pf-at pf-c pf-zhline" style={box(10, 207, 198, undefined, 18)}>
                    <span lang="zh-Hans">{word.zh}</span> <span className="pf-py">{word.py}</span>
                  </span>
                  <span className="pf-at pf-check" aria-hidden="true" style={box(192, -10, 36, 36)}><Check /></span>
                </button>
              );
            })}
          </div>
          {hint ? <Hint live style={at(240, 690, 520, 72)}>一根 / 两根 / 三根</Hint> : hintButton(at(240, 706))}
          {action(t[12], at(1000, 690, 200, 56), () => next("K_LANG", { quantity: one + 1 }), one === undefined)}
        </GameWindow>
      </>
    );
  }

  function sentence() {
    const i = Number(id.slice(1)) - 1,
      answer = language[i];
    const slots = answer.map((_, k) => picked[k] ?? -1);
    const line = answer.map((k) => t[5 + k * 3]).join("");
    const at = within(120, 290);
    const d3 = copy.D3;
    return (
      <>
        {wrong && toast(id === "L02" ? d3[0] : undefined)}
        {/* D3 (wrong answer) has no speech bubble or mission label. */}
        {!wrong && <JadeBubble at={[848, 24, 520, 176]} speaker="เถ้าแก่" zh={t[0]} py={t[1]} th={t[2]} onListen={() => listen(t[0], "ask")} />}
        {!wrong && <p className="pf-at pf-kicker2" style={box(120, 255, undefined, undefined, 20)}>ภารกิจภาษา {i + 1} / 5</p>}
        <GameWindow at={[120, 290, 1200, 480]} className={"pf-mission" + (wrong ? " is-wrong" : "")}>
          {!wrong && (
            <>
              <h2 className="pf-at pf-c pf-prompt" style={at(220, 315, 1000, undefined, 42)}>{t[3]}</h2>
              <Speaker zh={line} style={at(464, 383, 38, 38)} onListen={() => listen(line, "example")} />
              <p className="pf-at pf-c pf-instruction" style={at(220, 389, 1000, undefined, 22)}>{t[4]}</p>
            </>
          )}
          <WordOrder
            words={[0, 1, 2, 3, 4].map((j) => ({ zh: t[5 + j * 3], py: t[6 + j * 3], meaning: t[7 + j * 3] }))}
            order={deal}
            slots={slots}
            answer={wrong ? answer : undefined}
            disabled={wrong || solved}
            showMeaning={wrong || solved}
            state={solved ? "correct" : wrong ? "wrong" : undefined}
            onListen={(j) => listen(t[5 + j * 3], "w" + j)}
            onChange={(nextSlots, move) => {
              if (move.kind === "place") tm.pick(move.word);
              else tm.change();
              pick(nextSlots);
            }}
          />
          {wrong ? (
            <Hint live style={at(200, 480, 520, 122)}>{zt(id === "L02" ? d3[1] : hints[i])}</Hint>
          ) : hint ? (
            <Hint live style={at(160, 698, 620, 62)}>{zt(hints[i])}</Hint>
          ) : (
            hintButton(at(160, 706))
          )}
          {wrong
            ? action("ลองใหม่", at(1080, 700, 200, 56), tryAgain)
            : action(
                "พูด",
                at(1080, 700, 200, 56),
                () => {
                  if (answer.every((v, j) => slots[j] === v)) {
                    // Let the right answer breathe: glow, sweep and the sentence, then save and move on.
                    setSolved(true);
                    listen(line, "answer");
                    window.setTimeout(() => check(true, slots), 1400);
                  } else check(false, slots);
                },
                solved || slots.some((v) => v < 0),
              )}
        </GameWindow>
      </>
    );
  }

  function knowledge() {
    return (
      <>
        <span className="pf-at pf-c pf-pill-red" style={box(540, 56, 360, 34, 15)}>{t[0]}</span>
        <h1 className="pf-at pf-c pf-didyou" style={box(120, 86, 1200, undefined, 76)}>{t[1]}</h1>
        <p className="pf-at pf-c pf-gold" style={box(120, 212, 1200, undefined, 20)}>{inline(t[2])}</p>
        <p className="pf-at pf-c" style={box(120, 246, 1200, undefined, 18)}>{t[3]}</p>
        <div className="pf-flat pf-facts">
          {[4, 9, 14].map((k, i) => {
            const x = 120 + i * 420;
            const zh = hasHan(t[k + 1]);
            const at = within(x, 290);
            return (
              <article key={k} className="pf-at pf-keep pf-fact" style={box(x, 290, 380, 290)}>
                <b className="pf-at pf-c pf-num-red" style={at(x + 20, 308, 36, 36, 16)}>{t[k]}</b>
                <strong className={"pf-at pf-c pf-big" + (zh ? " pf-zh" : "")} lang={zh ? "zh-Hans" : undefined} style={at(x + 28, zh ? 330 : 326, 324, undefined, zh ? 54 : 56)}>{t[k + 1]}</strong>
                <small className={"pf-at pf-c" + (zh ? " pf-py" : "")} style={at(x + 28, 412, 324, undefined, 14)}>{t[k + 2]}</small>
                <h2 className="pf-at pf-c pf-prompt" style={at(x + 28, 446, 324, undefined, 21)}>{t[k + 3]}</h2>
                <p className="pf-at pf-c" style={at(x + 28, 482, 324, undefined, 16)}>{phrases(t[k + 4])}</p>
                {zh && <Speaker zh={t[k + 1]} style={at(x + 319, 302, 48, 48)} onListen={() => listen(t[k + 1], "fact" + (i + 1))} />}
              </article>
            );
          })}
        </div>
        <MuayLine y={630} name={t[19]} zh={t[20]} py={t[21]} th={t[22]} onListen={() => listen(t[20], "muay")} />
        {action(t[23], box(1168, 666, 200, 56))}
      </>
    );
  }

  function placeStory() {
    const at = within(160, 450);
    const [th, zh] = [t[7].replace(/\p{Script=Han}+/u, "").trim(), chineseOf(t[7])];
    return (
      <>
        <span className="pf-at pf-c pf-pill-dark" style={box(620, 72, 200, 36, 16)}>{t[1]}</span>
        <h1 className="pf-at pf-c pf-place" style={box(120, 122, 1200, undefined, 44)}>{inline(t[2])}</h1>
        <p className="pf-at pf-c pf-gold pf-py" style={box(120, 190, 1200, undefined, 18)}>{t[3]}</p>
        <GameWindow at={[160, 450, 1120, 300]} className="pf-story">
          {image(background(id), at(200, 490, 300, 220), "pf-photo")}
          <small className="pf-at pf-gold" style={at(640, 494, undefined, undefined, 16)}>{t[6]}</small>
          <h2 className="pf-at pf-nowrap pf-prompt" style={at(640, 518, undefined, undefined, 24)}>{th} <Tap py={pinyinFor(zh)}>{zh}</Tap></h2>
          <p className="pf-at pf-bullets" style={at(540, 590, 620, undefined, 17)}>{t[8]}</p>
          {action(t[9], at(1040, 668, 200, 56))}
        </GameWindow>
      </>
    );
  }

  function ticket() {
    const place = places.find((p) => id.startsWith(p))!;
    const target = ({ WANG: "C3", SUMMER: "C3", NANLUO: "SHICHAHAI_PRE", TSINGHUA: "SHICHAHAI_PRE", SHICHAHAI: "P3" } as const)[place];
    return (
      <>
        {kicker(t[0])}
        <div className="pf-at pf-keep pf-ticket" style={box(500, 230, 440, 330)}>
          {image(background(id), box(14, 14, 412, 200))}
          <i className="pf-at pf-perf" aria-hidden="true" style={box(20, 239, 400, 2)} />
          <b className="pf-at pf-nowrap" style={box(24, 250, undefined, undefined, 26)}>{t[3]}</b>
          <small className="pf-at pf-nowrap" lang="zh-Hans" style={box(24, 292, undefined, undefined, 18)}>{inline(t[4])}</small>
          <span className="pf-at pf-seal" lang="zh-Hans" aria-hidden="true" style={box(334, 255, 72, 72, 36)}>{t[5]}</span>
        </div>
        <h2 className="pf-at pf-c pf-title44" style={box(0, 600, 1440, undefined, 44)}>{inline(t[1])}</h2>
        <p className="pf-at pf-c pf-line" style={box(0, 664, 1440, undefined, 20)}>{t[2]}</p>
        {/* The frame has no button; the story needs one to go on, so the standard one sits on the usual line. */}
        {action("เก็บลงบัตร", box(620, 712, 200, 56), () => next(target, { tickets: [...trip.tickets, place] }))}
      </>
    );
  }

  function kitchen() {
    const free = id === "G2_FREE",
      recipe = id === "F01" ? [0, 1] : [2, 8];
    const at = within(60, 40);
    const labels = Array.from({ length: 9 }, (_, i) => (i === 8 ? "ข้าวโพด" : t[4 + i * 2]));
    // Figma draws eight tiles; F02 (ไก่–ข้าวโพด) cannot be answered without the ninth, which stands under the plate.
    const spot = (i: number) => (i === 8 ? [660, 562] : [[110, 296][i % 2], [150, 370][Math.floor(i / 2)]].map((v, axis) => (i >= 4 && axis === 0 ? [976, 1162][i % 2] : i >= 4 ? [150, 370][Math.floor(i / 2) - 2] : v)));
    const spots = plateSpots(picked.length);
    return (
      <GameWindow at={[60, 40, 1320, 740]} className="pf-kitchen">
        <h2 className="pf-at pf-nowrap pf-prompt" style={at(110, 70, undefined, undefined, 26)}>{t[1]}</h2>
        <p className="pf-at pf-muted" style={at(110, 108, undefined, undefined, 16)}>{t[2]}</p>
        <i className="pf-at pf-icon" aria-hidden="true" style={{ ...at(1117, 70, 35, 35), "--icon": `url(${icon("tap")})` } as React.CSSProperties} />
        <p className="pf-at pf-nowrap pf-counter" aria-live="polite" style={at(1160, 76, undefined, undefined, 16)}>
          {t[3].replace(/\d+/, String(picked.length))}
        </p>
        <div className="pf-flat pf-foods">
          {labels.map((s, i) => {
            const zh = i === 8 ? "玉米" : t[5 + i * 2];
            const [x, y] = spot(i);
            return (
              <button
                key={s}
                disabled={wrong}
                className="ff-paper pf-at pf-keep pf-food"
                style={at(x, y, 168, 196)}
                aria-pressed={picked.includes(i)}
                onClick={() => {
                  listen(zh, "food" + i);
                  toggle(i);
                }}
              >
                {image(27 + i, box(18, 17, 132, 112))}
                <b className="pf-at pf-c" style={box(4, 128, 160, undefined, 16)}>{s}</b>
                <span className="pf-at pf-c pf-zhline pf-two" style={box(4, 150, 160, undefined, 14)}>
                  <span lang="zh-Hans">{zh}</span> <span className="pf-py">{pinyinFor(zh)}</span>
                </span>
                <span className="pf-at pf-check" aria-hidden="true" style={box(142, -10, 36, 36)}><Check /></span>
              </button>
            );
          })}
        </div>
        <div className="pf-at pf-keep pf-plate" aria-live="polite" style={at(500, 160, 440, 380)}>
          {/* On the wrapper every ingredient is already minced or chopped. */}
          {picked.map((v, i) => {
            const [x, y, w, h] = spots[i];
            return <span key={v} className="pf-at ff-chopped" style={{ ...box(x - 500, y - 160, w, h), backgroundImage: `url(${chopped[v]})` }} />;
          })}
          <p className="pf-at pf-c" style={box(60, 322, 320, undefined, picked.length > 4 ? 13 : 17)}>{picked.map((i) => labels[i]).join(" · ") || copy.F01[20]}</p>
        </div>
        {wrong && toast()}
        <Hint live={wrong} style={at(110, 620, 520, 92)}>{wrong ? questions[id === "F01" ? 5 : 6].reason : t[22]}</Hint>
        {wrong
          ? action("ลองใหม่", at(1110, 690, 200, 56), tryAgain)
          : action(
              t[23],
              at(1110, 690, 200, 56),
              () =>
                free
                  ? next("WRAP1", { filling: picked })
                  : check(picked.length === 2 && recipe.every((i) => picked.includes(i))),
              !picked.length,
            )}
      </GameWindow>
    );
  }

  function render() {
    if (award)
      return (
        <TitleReward
          copy={["ได้รับฉายาใหม่", "", "ฉายา · " + ["จบช่วงสั่งอาหาร", "จบช่วงขอพร", "จบช่วงห่อเกี๊ยว"][badge] + " ปั๊มลงบัตรแล้ว", "เก็บลงบัตร"]}
          options={[partTitles[badge]]}
          selected={undefined}
          onSelect={() => {}}
          onCollect={() => setTitled(true)}
        />
      );
    if (id === "S3" || id === "POST_START") {
      const at = within(360, 220);
      return (
        <section className="pf-at pf-modal" style={box(360, 220, 720, 348)}>
          {[0, 1, 2, 3].map((i) => <i key={i} className="pf-fret" aria-hidden="true" />)}
          <h2 className="pf-at pf-c" style={at(400, 278, 640, undefined, 40)}>{phrases(t[0])}</h2>
          <i className="pf-at pf-knot" aria-hidden="true" style={at(560, 352, 320, 32)} />
          <p className="pf-at pf-c" style={at(400, 408, 640, undefined, 20)}>{t[1]}</p>
          {id === "S3" && <Link className="action secondary pf-at pf-btn" style={at(512, 462, 200, 56)} href="/">{t[2]}</Link>}
          {action(t.at(-1)!, at(728, 462, 200, 56))}
        </section>
      );
    }
    if (/^PRE|^POST\d|^REVIEW/.test(id) || id === "F03") return quiz();
    if (id === "S5") {
      const scores = [
        [0, 5],
        [5, 8],
        [8, 10],
      ].map(([a, b]) => trip.pre.slice(a, b).filter((v, j) => v === questions[a + j].correct).length / (b - a));
      const options = scores.flatMap((v, i) => (v === Math.max(...scores) ? [i] : []));
      return (
        <TitleReward
          copy={t}
          options={options}
          selected={one}
          onSelect={choose}
          onCollect={(title) => next("S6", { title })}
        />
      );
    }
    if (id === "S6" || id === "R5") {
      const s6 = id === "S6";
      return (
        <>
          {kicker(s6 ? "ได้รับไอเทมใหม่" : "บัตรนักเดินทางเลื่อนระดับ")}
          <CardReveal style={box(400, s6 ? 120 : 140, 640, 400)}>
            <TravelerCard trip={trip} name={name} playerId={playerId} wish={wish} highlight={s6 ? { title: trip.title } : { level: true }} />
          </CardReveal>
          <h1 className="pf-at pf-c pf-title44" style={box(0, 570, 1440, undefined, 44)}>{s6 ? "บัตรนักเดินทาง" : inline("ขาประจำแห่งปักกิ่ง · 老顾客")}</h1>
          <p className="pf-at pf-c pf-line" style={box(0, 634, 1440, undefined, 20)}>{inline(s6 ? "Lv.1 คนผ่านทาง 过客" : "Lv.3 คนคุ้นทาง → Lv.4 ขาประจำ")}</p>
          {action(s6 ? "เริ่มตอน 1" : "เก็บลงบัตร", box(620, 704, 200, 56))}
        </>
      );
    }
    if (id === "X2")
      return (
        <>
          <CardReveal style={box(120, 110, 720, 450)}>
            <TravelerCard trip={trip} name={name} playerId={playerId} wish={wish} />
          </CardReveal>
          <p className="pf-at pf-gold" style={box(900, 82, undefined, undefined, 16)}>ด้านหลัง</p>
          <div className="pf-at pf-cardbox" style={box(900, 110, 420, 263)}>
            <TravelerCardBack trip={trip} name={name} wish={wish} />
          </div>
          <ShareCard trip={trip} name={name} />
        </>
      );
    if (/^[CV]\d/.test(id)) return choiceScreen();
    if (id.startsWith("ST"))
      return (
        <>
          <span className="pf-at pf-c pf-pill-dark" style={box(582, 72, 276, 45, 21)}>หยุดก่อนเริ่มเกม</span>
          <h1 className="pf-at pf-c pf-kanit" style={box(120, 390, 1200, undefined, 52)}>{t[3]}</h1>
          <p className="pf-at pf-c pf-kanit pf-invite-sub" style={box(120, 452, 1200, undefined, 26)}>{t[8]}</p>
          <MuayLine y={520} name={t[4]} zh={t[5]} py={t[6]} th={t[7]} onListen={() => listen(t[5], "muay")} />
          {action("เริ่มเล่น", box(580, 714, 280, 56, 23))}
        </>
      );
    if (id === "D1") return practice();
    if (/^L\d/.test(id)) return sentence();
    if (["K_LANG", "K5", "K_SOC"].includes(id)) return knowledge();
    if (id === "E1") {
      const at = within(100, 70);
      return (
        <GameWindow at={[100, 70, 1240, 690]} className="pf-wishes">
          <h2 className="pf-at pf-c" style={at(140, 110, 1160, undefined, 36)}>{t[1]}</h2>
          <p className="pf-at pf-c pf-gold" style={at(140, 164, 1160, undefined, 17)}>{inline(t[2])}</p>
          <WishTags labels={t.slice(3, 9)} chosen={one} choose={(i) => pick([i])} />
          <Hint style={at(170, 580, 520, 122)}>{t[10]}</Hint>
          {action(
            t[11],
            at(1060, 680, 200, 56),
            () => {
              write("");
              next(one === 5 ? "E3" : "E2", { wish: one });
            },
            one === undefined,
          )}
        </GameWindow>
      );
    }
    if (id === "E2") {
      const at = within(140, 90);
      const topic = copy.E1[3 + trip.wish!];
      return (
        <GameWindow at={[140, 90, 1160, 630]} className="pf-prayer">
          <figure className="pf-at pf-keep pf-wishtag" style={at(200, 138, 248, 437)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- small SVG, already sized */}
            <img src={wishArt(trip.wish!, true)} alt="" />
            <figcaption>{topic}</figcaption>
          </figure>
          <h2 className="pf-at pf-nowrap" style={at(520, 150, undefined, undefined, 36)}>{trip.wish === 2 ? inline(t[2]) : "พรเรื่อง" + topic}</h2>
          <label className="pf-at pf-nowrap" htmlFor="wish-text" style={at(520, 218, undefined, undefined, 25.6)}>{t[3]}</label>
          <textarea id="wish-text" className="pf-at pf-field" style={at(520, 269, 608, 90, 31)} rows={1} maxLength={140} placeholder={trip.wish === 2 ? t[4] : undefined}
            value={wish} onChange={(e) => write(e.target.value)} />
          {trip.wish === 2 && (
            <>
              <p className="pf-at pf-muted" style={at(520, 380, undefined, undefined, 15)}>{t[5]}</p>
              <div className="pf-flat pf-presets">
                {t.slice(6, 9).map((x, i) => (
                  <button key={x} type="button" className="pf-at pf-preset" aria-pressed={wish === x} style={at(520 + i * 240, 410, 226, 46, 15)} onClick={() => write(x)}>
                    {x}
                  </button>
                ))}
              </div>
            </>
          )}
          <label className="pf-at pf-checkrow" style={at(520, 490, 640, 36, 20.8)}>
            <input type="checkbox" checked={privateWish} onChange={() => hide(!privateWish)} /> {t[9]}
          </label>
          <button className="action secondary pf-at pf-btn" style={at(520, 620, 200, 56)} onClick={() => next("E1")}>
            {t[10]}
          </button>
          {action(
            t[11],
            at(740, 620, 200, 56),
            () => {
              if (privateWish) write("");
              next();
            },
            !wish.trim(),
          )}
        </GameWindow>
      );
    }
    if (id.endsWith("_K")) return placeStory();
    if (id.endsWith("_TICKET")) return ticket();
    if (id === "G1") {
      const at = within(90, 50);
      return (
        <GameWindow at={[90, 50, 1260, 720]} className="pf-howto">
          <h2 className="pf-at pf-nowrap" style={at(140, 86, undefined, undefined, 32)}>{inline(t[1])}</h2>
          <div className="pf-flat pf-guide">
            {[3, 7, 11, 15, 19].map((k, i) => {
              const word = splitWord(t[k + 1]);
              return (
                <article key={i} className="pf-at pf-keep pf-guidecard" style={at(140 + i * 236, 150, 216, 330)}>
                  {image(22 + i, box(8, 20, 200, 160))}
                  <i className="pf-at pf-step" style={box(88, 10, 40, 40, 20)}>{i + 1}</i>
                  <b className="pf-at pf-c" style={box(8, 190, 200, undefined, 22)}>{t[k]}</b>
                  <button type="button" className="pf-at pf-c pf-zhline pf-tap" style={box(8, 224, 200, undefined, 15)} onClick={() => listen(word.zh, "step" + (i + 1))} aria-label={"ฟังเสียง " + word.zh}>
                    <span lang="zh-Hans">{word.zh}</span> <span className="pf-py">{word.py}</span>
                  </button>
                  <small className="pf-at pf-c" style={box(12, 252, 192, undefined, 15)}>{phrases(t[k + 2])}</small>
                </article>
              );
            })}
          </div>
          <Hint title={t.at(-2)} style={at(140, 500, 1160, 92)}>{inline(t.at(-1)!)}</Hint>
          <JadeBubble small at={[160, 558, 456, 154]} zh={t[24]} py={t[25]} th={t[26]} onListen={() => listen(t[24], "ask")} />
          {action(t[27], at(1100, 690, 200, 56))}
        </GameWindow>
      );
    }
    if (["F01", "F02", "G2_FREE"].includes(id)) return kitchen();
    if (id === "G4") {
      const at = within(140, 40);
      return (
        <>
          <GameWindow at={[140, 40, 1160, 600]} corners={false}>
            <h2 className="pf-at pf-nowrap" style={at(190, 80, undefined, undefined, 32)}>{t[1]}</h2>
            <p className="pf-at pf-muted" style={at(190, 128, undefined, undefined, 17)}>{t[2]}</p>
            <i className="pf-at pf-rule" aria-hidden="true" style={at(190, 170, 1060, 1)} />
            {/* The frame leaves this area empty; it holds the player's own dumpling from the same Figma kit. */}
            <span className="pf-at ff-image" style={{ ...at(250, 230, 340, 272), backgroundImage: `url(${dumpling(trip.filling, "cut") ?? "/figma/dumpling/result-bad.webp"})` }} />
            <p className="pf-at pf-c pf-odd" style={at(200, 550, 440, undefined, 18)}>{t[3]}</p>
            <Hint title={t[4]} style={at(700, 230, 520, 122)}>{t[5]}</Hint>
            <button className="action secondary pf-at pf-btn" style={at(700, 540, 200, 56)} onClick={() => next("L05")}>{t[6]}</button>
            {action(t[7], at(1030, 540, 200, 56), () => next("G2_FREE"))}
          </GameWindow>
          <MuayLine y={650} name={t[8]} zh={t[9]} py={t[10]} th={t[11]} onListen={() => listen(t[9], "muay")} />
        </>
      );
    }
    if (id === "G5")
      return (
        <>
          <span className="pf-at pf-bloombox" style={box(420, 40, 600, 600)}><GoldenBloom /></span>
          {kicker(t[0])}
          <span className="pf-at ff-image" style={{ ...box(520, 180, 400, 320), backgroundImage: "url(/figma/dumpling/result-good.webp)" }} />
          <h1 className="pf-at pf-c pf-title44" style={box(0, 540, 1440, undefined, 44)}>{inline(t[1])}</h1>
          <p className="pf-at pf-c pf-line" style={box(0, 604, 1440, undefined, 20)}>{inline(t[2])}</p>
          {action(t[3], box(620, 704, 200, 56))}
        </>
      );
    // RESULT
    return (
      <>
        {kicker(t[0])}
        <div className="pf-at pf-token" style={{ ...box(605, 150, 231, 340), "--token-w": "calc(231 * var(--u))" } as React.CSSProperties}>
          <TitleToken title={trip.title ?? 0} swing />
        </div>
        <h1 className="pf-at pf-c pf-title44" style={box(0, 580, 1440, undefined, 44)}>{t[1]}</h1>
        <p className="pf-at pf-c pf-line" style={box(0, 644, 1440, undefined, 20)}>{t[2]}</p>
        {action(t[3], box(620, 704, 200, 56))}
      </>
    );
  }

  // Screens with their own full-screen composition.
  const tutorial = tutorials[id];
  const leave = (how: string) => {
    tm.action(how);
    next();
  };
  const step = +id.slice(-1);
  const whole = tutorial ? (
    <TutorialScreen data={tutorial} skip={() => leave("skip")} start={() => leave("start")} />
  ) : movie ? (
    <>
      <StoryClip shots={clipFor(id, episode)} caption={t[0]} advance={() => next()} />
      {id === "P3" && <CallCard />}
    </>
  ) : id === "E3" ? (
    <PrayerWheel wish={trip.wish} label={trip.wish === undefined ? "" : copy.E1[3 + trip.wish]} title={t[2]} hint={t[5]}
      done={() => next()} />
  ) : badge >= 0 && !award ? (
    <CompletionScreen
      card={<TravelerCard trip={trip} name={name} playerId={playerId} wish={wish} highlight={{ stamp: badge, title: partTitles[badge], level: true }} />}
      kicker={id === "E5" ? "จบตอนที่ 3" : "ได้ตราใหม่"}
      heading={["หมวยสั่งอาหารได้แล้ว!", "ได้ตราความหวัง!", "ได้ตรารสชาติ! ครบ 3 ตรา"][badge]}
      detail={
        <ZhText interactive={false}>{[
          "ได้ตรา 言 สื่อสาร · เก็บประโยคนี้ไว้ในบัตรกัน",
          "ได้ตรา 愿 ความหวัง · พรของคุณบันทึกไว้ในบัตรแล้ว",
          "ดูตอนจบให้ครบเพื่อเลื่อนเป็นขาประจำแห่งปักกิ่ง",
        ][badge]}</ZhText>
      }
      memory={
        badge === 1 && trip.wish !== undefined
          ? { src: wishArt(trip.wish, true), alt: "ป้ายขอพร", cutout: true }
          : { src: path([4, 11, 16][badge]), alt: ["ปาท่องโก๋", "ป้ายขอพร", "เกี๊ยว"][badge], cutout: badge !== 1 }
      }
      actions={<button className="action primary" onClick={() => next()}>เก็บและดูเรื่องราวต่อ</button>}
    />
  ) : id.startsWith("WRAP") ? (
    <WrapStep
      key={id}
      step={step}
      trip={trip}
      filling={trip.filling}
      tm={tm}
      next={() => (step === 5 ? next(trip.filling.some((v) => v >= 5 && v <= 7) ? "G4" : "G5") : next())}
    />
  ) : null;

  const art = sceneArt(id);
  // The film itself never has them.
  // Screens whose own panel already carries the gold corners do not repeat them on the stage.
  const framed = award || id !== "SHICHAHAI_TICKET" && (!whole ? !/^(PRE|POST\d|REVIEW|L\d|F0|G\d|D\d|E\d)/.test(id) && !id.endsWith("_K") : badge >= 0 || id === "E3");
  return (
    <div
      data-screen={id}
      data-art={art?.on}
      data-stage={whole ? undefined : "canvas"}
      data-frame={award || ["S5", "S6", "R5", "RESULT"].includes(id) || id.endsWith("_TICKET") ? 20 : undefined}
      className={"ff-stage " + (movie ? "ff-play" : reward || id.startsWith("WRAP") ? "ff-glow" : "")}
      style={{
        backgroundImage: reward || movie || id.startsWith("WRAP") ? undefined : "url(" + path(background(id, trip.tickets)) + ")",
        ...(!whole && !reward && { "--shade": shade(id) }),
        ...(art && { "--scene-art": `url(${art.src})`, "--scene-art-opacity": art.opacity }),
      } as React.CSSProperties}
    >
      {whole ?? <Canvas>{render()}</Canvas>}
      {art?.on === "stage" && <span className="ff-art" aria-hidden="true" />}
      {framed && <GoldCorners />}
    </div>
  );
}
