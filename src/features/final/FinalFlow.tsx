"use client";

import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";
import { copy, questions, screens } from "./content";
import { missions, type Trip } from "./progress";
import { useTrip } from "./useTrip";
import { speak } from "./Film";
import { StoryClip } from "./StoryClip";
import { clipFor } from "./clips";
import { WrapStep } from "./Wrap";
import { TutorialScreen, tutorials } from "./Tutorial";
import { GoldCorners } from "@/components/ui/GoldCorners";
import { chopped, dumpling, sceneArt } from "@/data/figma-art";
import { WordOrder } from "./WordOrder";
import { GameWindow, HintBox, PrayerWheel, WishTags } from "./Temple";
import { Zh, ZhLine, ZhText, chineseOf } from "@/components/ui/Zh";
import { pinyinFor } from "@/data/pinyin";
import { AnswerCard } from "@/components/ui/AnswerCard";
import { GoldenBloom } from "@/components/ui/GoldenBloom";
import { KnowledgeDialogue, type DialoguePage } from "@/components/ui/KnowledgeDialogue";
import { useScreenTelemetry } from "./telemetry";
import { Card } from "./Card";
import { TravelerCard, stamps } from "@/components/traveler/TravelerCard";
import { TitleReward } from "@/components/traveler/TitleReward";
import { TitleToken } from "@/components/traveler/TitleToken";
import { CompletionScreen, type Memory } from "@/components/ui/CompletionScreen";
import { useMovieStore } from "@/stores/useMovieStore";
import { episodes } from "@/data/episodes";
import { episodeSummaries } from "@/data/episode-summaries";
import { episodeStatuses } from "./episodes";
import { finishedBetween, isPast, resolveEntry, type Entry, type EntryRequest } from "./episode-entry";
import { wishArt } from "./Temple";
import type { EpisodeId } from "@/types/movie";

const places = ["WANG", "SUMMER", "NANLUO", "TSINGHUA", "SHICHAHAI"] as const;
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
const path = (i: number) => (i === 35 ? chopped[8] : "/final/" + i + ".webp");
const hasHan = (s: string) => /\p{Script=Han}/u.test(s);
/** Any copy line that may contain Chinese: pinyin under every run, tap to hear. */
const zt = (s: string, interactive = true) => <ZhText interactive={interactive}>{s}</ZhText>;

/** Film still behind each screen (Figma frames, "ภาพค้าง" layer). Index into public/final. */
function background(id: Trip["screen"]) {
  const place = places.findIndex((p) => id.startsWith(p + "_"));
  if (place >= 0) return place + 10;
  if (id === "P1B") return 7;
  if (id === "P3") return 15;
  if (["K5", "K_SOC", "ST2", "V01", "V02", "T03", "E1", "E2", "E3", "P2", "P2_CONT", "E5", "C2", "C3"].includes(id)) return 2;
  if (["P1A", "ST1", "T01", "D1", "K_LANG", "T02", "L01", "L02", "L03", "D5", "L04", "L05"].includes(id)) return 3;
  if (/^(ST3|G\d|T04|F0[12]|WRAP\d|G2_FREE)$/.test(id)) return 18;
  if (/^(P4|R5|POST_START|POST\d+)$/.test(id)) return 20;
  return 0;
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

/** Mission number and situation line for each language screen (Figma "L01 · …" frames 748:1587–748:1910). */
const briefs: Record<string, readonly [number, string]> = {
  L01: [1, "หมวยมาถึงร้านมื้อเช้า ช่วยหมวยเริ่มบทสนทนา"],
  L02: [2, "หมวยชี้ปาท่องโก๋และต้องการหนึ่งแท่ง"],
  L03: [3, "หมวยอยากสั่งเพิ่มให้เพื่อน รวมเป็นสองแท่ง"],
  L04: [6, "หลังเที่ยว หมวยกลับมาร้านเดิม คราวนี้อยากลองเกี๊ยว"],
  L05: [10, "หลังรับเกี๊ยว หมวยอยากขอบคุณเถ้าแก่"],
};

export function FinalFlow({ playerId, name, request = {} }: { playerId: string; name: string; request?: EntryRequest }) {
  const saved = useTrip(playerId);
  const [wish, write] = useState("");
  const main = useMovieStore((s) => s.main);
  const legacyUnlocked = useMovieStore((s) => s.unlocked);
  const hydrated = useMovieStore((s) => s.hydrated);
  // How this visit opened (resume the saved journey or replay one episode), decided once both progress sources are loaded.
  const [entry, setEntry] = useState<Entry>();
  // A replay runs on a copy of the trip and never saves, so research data and progress stay as the first play left them.
  const [copyTrip, setCopyTrip] = useState<Trip>();
  const [replayEnded, setReplayEnded] = useState(false);
  // Episode reward shown above the next screen (display only; the move itself is already saved).
  const [finished, setFinished] = useState<EpisodeId[]>([]);
  if (!entry && saved.trip && hydrated) {
    const decided = resolveEntry(request, saved.trip, main, legacyUnlocked);
    setEntry(decided);
    if (decided.mode === "replay") setCopyTrip({ ...saved.trip, screen: decided.from });
  }
  const replay = entry?.mode === "replay" ? entry : null;
  const trip = replay ? copyTrip : entry ? saved.trip : undefined;

  function update(patch: Partial<Trip>) {
    const current = replay ? copyTrip : saved.trip;
    if (!current) return;
    const nextTrip = { ...current, ...patch };
    if (replay) {
      if (isPast(nextTrip, replay.until)) return setReplayEnded(true);
      return setCopyTrip({ ...nextTrip, revision: current.revision + 1 });
    }
    // Episodes completed by this move. EP3 (E5) and EP6 (P4 → R5) already end on their own reward screen.
    const done = ["E5", "P4"].includes(current.screen) ? [] : finishedBetween(current, nextTrip);
    if (done.length) setFinished(done);
    saved.update(patch);
  }

  const home = (
    <Link className="action secondary" href="/">
      กลับหน้าหลัก
    </Link>
  );
  let overlay: React.ReactNode = null;
  if (trip && replay && replayEnded) {
    const nextEpisode = (replay.episode + 1) as EpisodeId;
    const open = replay.episode < 6 && !!saved.trip && episodeStatuses(main, saved.trip).status(nextEpisode) !== "locked";
    overlay = (
      <EpisodeReward
        key="replay-end"
        trip={trip}
        name={name}
        playerId={playerId}
        episodes={[replay.episode]}
        actions={
          <>
            {open && (
              <a className="action primary" href={"/watch?ep=" + nextEpisode}>
                ดูตอนถัดไป
              </a>
            )}
            {home}
          </>
        }
      />
    );
  } else if (trip && finished.length) {
    overlay = (
      <EpisodeReward
        key={"done-" + finished.join("-")}
        trip={trip}
        name={name}
        playerId={playerId}
        episodes={finished}
        actions={
          <button className="action primary" autoFocus onClick={() => setFinished([])}>
            เก็บและดูเรื่องราวต่อ
          </button>
        }
      />
    );
  }

  return (
    <main className="ff" data-replay={replay ? replay.episode : undefined}>
      <Link href="/" className="ff-close" aria-label="กลับหน้าหลัก">
        <X />
      </Link>
      {replay && <small className="ff-replay-tag">ดูซ้ำตอน {replay.episode} · ไม่บันทึกคำตอบซ้ำ</small>}
      {saved.offline && !replay && (
        <small className="ff-offline" role="status">
          ซิงก์ไม่สำเร็จ โปรดตรวจสอบการเชื่อมต่อ
        </small>
      )}
      {trip ? (
        <>
          {!overlay && (
            <Step
              key={trip.screen}
              trip={trip}
              update={update}
              name={name}
              playerId={playerId}
              episode={replay?.episode}
              wish={wish}
              write={write}
            />
          )}
          {overlay}
        </>
      ) : (
        <p>กำลังโหลดความคืบหน้า…</p>
      )}
    </main>
  );
}

/** Memory picture per episode: a transparent cut-out from the project when one exists, otherwise the episode photo. */
function episodeMemory(episode: EpisodeId, trip: Trip): Memory {
  if (episode === 1 || episode === 6) return { src: path(16), alt: "เกี๊ยว", cutout: true };
  if (episode === 2) return { src: path(4), alt: "ปาท่องโก๋", cutout: true };
  if (episode === 3 && trip.wish !== undefined) return { src: wishArt(trip.wish, true), alt: "ป้ายขอพร", cutout: true };
  // EP4 ends leaving the temple (its photo); EP5 at the place the player chose first.
  const place = episode === 5 ? trip.tickets[0] : undefined;
  return { src: path(place ? places.indexOf(place) + 10 : 2), alt: "", cutout: false };
}

function EpisodeReward({ trip, name, playerId, episodes: list, actions }: {
  trip: Trip;
  name: string;
  playerId: string;
  episodes: EpisodeId[];
  actions: React.ReactNode;
}) {
  const last = Math.max(...list) as EpisodeId;
  return (
    <CompletionScreen
      overlay
      card={<TravelerCard trip={trip} name={name} playerId={playerId} />}
      kicker={"จบตอนที่ " + (list.length > 1 ? list[0] + "–" + last : last)}
      heading={episodes[last - 1].title}
      detail={episodeSummaries[last]}
      memory={episodeMemory(last, trip)}
      actions={actions}
    />
  );
}

/** Figma S3 / POST_START: a small framed notice in the middle of the scene. */
function Notice({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="ff-panel ff-notice">
      <GoldCorners small />
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="ff-row">{children}</div>
    </section>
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
function Step({ trip, update, name, playerId, episode, wish, write }: Props) {
  const id = trip.screen;
  const n = screens.indexOf(id);
  const t = copy[id];
  const [picked, pick] = useState<number[]>([]);
  const [hint, show] = useState(false);
  const [wrong, retry] = useState(false);
  const [privateWish, hide] = useState(true);
  const [solved, setSolved] = useState(false);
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
  const action = (label = "ถัดไป", run = () => next(), disabled = false) => (
    <button className="action primary" disabled={disabled} onClick={run}>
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
  const image = (i: number) => <span className="ff-image" style={{ backgroundImage: "url(" + path(i) + ")" }} />;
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
  function help(text: string) {
    if (wrong || hint)
      return (
        <div className="ff-hint" role="status">
          {wrong && <strong>เกือบแล้ว! </strong>}
          {text}
          {wrong &&
            action("ลองใหม่", () => {
              if (id === "F03") next("WRAP4");
              else {
                pick([]);
                retry(false);
              }
            })}
        </div>
      );
    return (
      <button
        className="ff-hint"
        onClick={() => {
          show(true);
          tm.feedback();
          if (mission)
            save({
              results: { ...trip.results, [mission]: { attempts: 0, passed: false, ...prior, hintUsed: true } },
            });
        }}
      >
        ขอคำใบ้
      </button>
    );
  }
  const movie = /^P[1-4]|_PRE$|_CONT$/.test(id);
  const reward =
    ["S5", "S6", "R5", "X2", "G5", "RESULT"].includes(id) || id.endsWith("_TICKET") || id.startsWith("WRAP");
  function render() {
    const tutorial = tutorials[id];
    if (tutorial) {
      const leave = (how: string) => {
        tm.action(how);
        next();
      };
      return <TutorialScreen data={tutorial} skip={() => leave("skip")} start={() => leave("start")} />;
    }
    if (movie) return <StoryClip shots={clipFor(id, episode)} caption={t[0]} advance={() => next()} />;
    if (id === "S3")
      return (
        <Notice title={t[0]} text={t[1]}>
          <Link className="action secondary" href="/">{t[2]}</Link>
          {action(t[3])}
        </Notice>
      );
    if (/^PRE|^POST\d|^REVIEW/.test(id) || id === "F03") {
      const review = id.startsWith("REVIEW"),
        post = id.startsWith("POST"),
        edge = id === "F03";
      const i = edge ? 7 : parseInt(id.replace(/\D/g, "")) - 1;
      const q = questions[i];
      const label = review ? "คำตอบและเหตุผล" : post ? "ลองนำทางเอง" : "ก่อนเดินทาง";
      return (
        <section className="ff-quiz kit-panel">
          <GoldCorners />
          <p>{edge ? t[11] : label + " · ข้อ " + (i + 1) + " / 10"}</p>
          {!edge && (
            <div className="ff-row">
              {questions.map((_, j) => (
                <span key={j} aria-current={j === i ? "step" : undefined}>
                  {j + 1}
                </span>
              ))}
            </div>
          )}
          <h2>
            <ZhText>{q.prompt}</ZhText>
          </h2>
          {(post || review ? q.post : [0, 1, 2, 3]).map((j, k) => {
            // Before answering show only the Chinese and its pinyin; the Thai meaning is part of the answer.
            const [shown, meaning] = q.choices[j].split(" — ");
            const zh = chineseOf(shown);
            return (
              <AnswerCard
                key={j}
                index={k + 1}
                text={shown}
                meaning={review ? meaning : undefined}
                selected={review ? q.correct === j : one === j}
                disabled={review || wrong}
                marks={
                  review
                    ? [trip.post[i] === j ? "คุณเลือก" : "", q.correct === j ? "ถูกต้อง" : ""].filter(Boolean)
                    : undefined
                }
                onSelect={() => {
                  if (zh) listen(zh, "opt" + j);
                  choose(j);
                }}
              />
            );
          })}
          {review && (
            <p>
              <ZhText>{q.reason}</ZhText>
            </p>
          )}
          {edge && wrong
            ? help(q.reason)
            : action(
                edge ? "ตรวจคำตอบ" : i === 9 ? (review ? "ดูบัตรนักเดินทาง" : "ส่งคำตอบ") : "ถัดไป",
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
    if (["S6", "D5", "E5", "G6", "R5", "X2"].includes(id)) {
      const badge = ["D5", "E5", "G6"].indexOf(id);
      const highlight = id === "S6" ? { title: true } : id === "R5" ? { level: true } : badge >= 0 ? { stamp: badge, level: true } : undefined;
      const card = <Card trip={trip} name={name} wish={wish} playerId={playerId} highlight={highlight} />;
      if (badge >= 0 || id === "R5")
        return (
          <CompletionScreen
            card={card}
            kicker={id === "E5" ? "จบตอนที่ 3" : id === "R5" ? "จบตอนที่ 6" : stamps[badge] ? "ได้ตราใหม่" : undefined}
            heading={id === "R5" ? "บัตรนักเดินทางเลื่อนระดับ" : ["หมวยสั่งอาหารได้แล้ว!", "ได้ตราความหวัง!", "ได้ตรารสชาติ! ครบ 3 ตรา"][badge]}
            detail={zt(
              id === "R5"
                ? "ขาประจำแห่งปักกิ่ง 老顾客 · ทำแบบทดสอบหลังเดินทางเพื่อปั๊มตราจบการเดินทาง"
                : [
                    "ได้ตรา 言 สื่อสาร · เก็บประโยคนี้ไว้ในบัตรกัน",
                    "ได้ตรา 愿 ความหวัง · พรของคุณบันทึกไว้ในบัตรแล้ว",
                    "ดูตอนจบให้ครบเพื่อเลื่อนเป็นขาประจำแห่งปักกิ่ง",
                  ][badge],
              false,
            )}
            memory={
              id === "R5"
                ? { src: path(19), alt: "เกี๊ยวที่หมวยห่อเอง", cutout: true }
                : badge === 1 && trip.wish !== undefined
                  ? { src: wishArt(trip.wish, true), alt: "ป้ายขอพร", cutout: true }
                  : { src: path([4, 11, 16][badge]), alt: ["ปาท่องโก๋", "ป้ายขอพร", "เกี๊ยว"][badge], cutout: badge !== 1 }
            }
            actions={action(id === "R5" ? "เก็บลงบัตร" : "เก็บและดูเรื่องราวต่อ")}
          />
        );
      return (
        <section className="ff-card-screen">
          {id !== "X2" && <p className="ff-card-kicker">{id === "S6" ? "ได้รับไอเทมใหม่" : "บัตรนักเดินทาง"}</p>}
          <div className="ff-card-glow">
            <GoldenBloom />
            {card}
          </div>
          {id === "X2" ? (
            <Link className="action primary" href="/">
              กลับหน้าหลัก
            </Link>
          ) : (
            action(id === "S6" ? "เริ่มตอน 1" : "เก็บลงบัตร")
          )}
        </section>
      );
    }
    if (id.startsWith("C") || id.startsWith("V")) {
      const routes = {
        C1: ["P1A", "P1B"],
        C2: ["WANG_PRE", "SUMMER_PRE"],
        C3: ["NANLUO_PRE", "TSINGHUA_PRE"],
      } as const;
      const pics = { C1: [3, 7], C2: [10, 11], C3: [12, 13] };
      const choice = id as keyof typeof routes;
      return (
        <>
          <h2>{t[1]}</h2>
          <div className="ff-row ff-choice">
            {[0, 1].map((i) => (
              <button
                key={i}
                className="ff-paper"
                disabled={wrong}
                onClick={() => {
                  listen(t[2 + 3 * i], "opt" + i);
                  tm.pick(i);
                  if (mission) check(i === 0, [i]);
                  else if (id === "C1") next(routes.C1[i], { breakfast: routes.C1[i] });
                  else next(routes[choice][i]);
                }}
              >
                {image(mission ? background(id) : pics[choice][i])}
                <strong>
                  <Zh zh={t[2 + 3 * i]} py={t[3 + 3 * i]} inline />
                </strong>
                {t[4 + 3 * i]}
              </button>
            ))}
          </div>
          {mission && (wrong ? help(questions[id === "V01" ? 8 : 9].reason) : <p>{t[8]}</p>)}
        </>
      );
    }
    if (id.startsWith("ST"))
      return (
        <div className="ff-invite">
          <h2>{t[3]}</h2>
          <div className="ff-dialog">
            <small>{t[4]}</small>
            <Zh zh={t[5]} py={t[6]} size="lg" />
            <p>{t[7]}</p>
          </div>
          {action("เริ่มเล่น")}
        </div>
      );
    if (id === "D1" || id.startsWith("L")) {
      const practice = id === "D1",
        i = Number(id.slice(1)) - 1,
        answer = language[i];
      const offset = practice ? 1 : 0;
      const brief = briefs[id];
      const slots = practice ? [] : answer.map((_, k) => picked[k] ?? -1);
      const sentence = practice ? "" : answer.map((k) => t[5 + k * 3]).join("");
      return (
        <>
          <div className="ff-speech">
            {practice && <ZhText>{t[13]}</ZhText>}
            <h2>
              <Zh zh={t[offset]} py={t[offset + 1]} size="lg" />
            </h2>
            <p>{t[offset + 2]}</p>
          </div>
          <section className={"ff-panel" + (brief ? " ff-mission" : "")}>
            <GoldCorners small />
            {brief ? (
              <header className="wo-head">
                <small>ภารกิจ {brief[0]} / 10 · ช่วยหมวยสื่อสาร</small>

                <h2>{t[3]}</h2>
                <p>{brief[1]}</p>
              </header>
            ) : (
              <div className="ff-row ff-language">
                {image(i >= 3 ? 16 : 4)}
                <h2>{t[offset + 3]}</h2>
              </div>
            )}
            {!brief && <p>{t[offset + 4]}</p>}
            {practice ? (
              <div className="ff-row">
                {[0, 1, 2].map((j) => {
                  const word = splitWord(t[7 + j * 2]);
                  return (
                    <button
                      key={j}
                      className="ff-paper"
                      data-word={j}
                      aria-pressed={picked.includes(j)}
                      onClick={() => {
                        listen(word.zh, "w" + j);
                        choose(j);
                      }}
                    >
                      <span className="ff-count" style={{ backgroundImage: `url(/figma/food/youtiao-${j + 1}.webp)` }} />
                      <Zh zh={word.zh} py={word.py} inline size="md" />
                      <small>{t[6 + j * 2]}</small>
                    </button>
                  );
                })}
              </div>
            ) : (
              <WordOrder
                words={[0, 1, 2, 3, 4].map((j) => ({ zh: t[5 + j * 3], py: t[6 + j * 3], meaning: t[7 + j * 3] }))}
                order={deal}
                slots={slots}
                disabled={wrong || solved}
                showMeaning={wrong}
                state={solved ? "correct" : wrong ? "wrong" : undefined}
                onListen={(j) => listen(t[5 + j * 3], "w" + j)}
                onChange={(nextSlots, move) => {
                  if (move.kind === "place") tm.pick(move.word);
                  else tm.change();
                  pick(nextSlots);
                }}
              />
            )}
            {brief && (
              <div className="ff-links">
                {/* Muay's own target sentence (what the player has to say), not the shopkeeper's question. */}
                <button onClick={() => listen(sentence, "example")}>ฟังประโยคตัวอย่าง</button>
                {help(hints[i])}
              </div>
            )}
            <div className="ff-row">
              {!brief && help(practice ? "一根 / 两根 / 三根" : hints[i])}
              {!wrong &&
                action(
                  practice ? t[12] : "พูดประโยค",
                  () => {
                    if (practice) return next("K_LANG", { quantity: one + 1 });
                    if (answer.every((v, j) => slots[j] === v)) {
                      // Let the right answer breathe: glow, sweep and the sentence, then save and move on.
                      setSolved(true);
                      listen(sentence, "answer");
                      window.setTimeout(() => check(true, slots), 1400);
                    } else check(false, slots);
                  },
                  practice ? one === undefined : solved || slots.some((v) => v < 0),
                )}
            </div>
          </section>
        </>
      );
    }
    if (id.startsWith("K")) {
      // Knowledge scenes play as a visual-novel dialogue over the film still: intro, three facts, Muay's line.
      const facts = [5, 10, 15].map((i): DialoguePage => {
        const zh = hasHan(t[i]);
        const [py, th] = t[i + 1].split(" · ");
        return {
          speaker: t[i + 2],
          title: zh ? (
            <>
              <Zh zh={t[i]} py={py} size="lg" /> <small>{th}</small>
            </>
          ) : (
            <>
              {t[i]} <small>{t[i + 1]}</small>
            </>
          ),
          text: t[i + 3],
        };
      });
      return (
        <KnowledgeDialogue
          key={id}
          onPage={(p) => tm.action("page-" + p)}
          onDone={() => next()}
          pages={[
            { speaker: t[1], title: zt(t[2]), text: t[3] },
            ...facts,
            { speaker: "หมวย", title: <Zh zh={t[20]} py={t[21]} size="lg" />, text: t[22] },
          ]}
        />
      );
    }
    if (id === "E1")
      return (
        <GameWindow className="ff-wishes">
          <h2>{t[1]}</h2>
          <ZhLine text={t[2]} />
          <WishTags labels={t.slice(3, 9)} chosen={one} choose={(i) => pick([i])} />
          <div className="ff-window-foot">
            <HintBox title={t[9]}>{t[10]}</HintBox>
            {action(
              t[11],
              () => {
                write("");
                next(one === 5 ? "E3" : "E2", { wish: one });
              },
              one === undefined,
            )}
          </div>
        </GameWindow>
      );
    if (id === "E2")
      return (
        <section className="ff-panel ff-prayer">
          <GoldCorners />
          <figure className="ff-wish">
            {/* eslint-disable-next-line @next/next/no-img-element -- small SVG, already sized */}
            <img src={wishArt(trip.wish!, true)} alt="" />
            <span>{copy.E1[3 + trip.wish!]}</span>
          </figure>
          <h2>พรเรื่อง{copy.E1[3 + trip.wish!]}</h2>
          <label>
            {t[3]}
            <textarea className="ff-paper" maxLength={140} value={wish} onChange={(e) => write(e.target.value)} />
          </label>
          {trip.wish === 2 && (
            <div className="ff-row">
              {t.slice(6, 9).map((x) => (
                <button key={x} className="ff-paper" onClick={() => write(x)}>
                  {x}
                </button>
              ))}
            </div>
          )}
          <label>
            <input type="checkbox" checked={privateWish} onChange={() => hide(!privateWish)} /> {t[9]}
          </label>
          <div className="ff-row">
            <button className="action secondary" onClick={() => next("E1")}>
              {t[10]}
            </button>
            {action(
              t[11],
              () => {
                if (privateWish) write("");
                next();
              },
              !wish.trim(),
            )}
          </div>
        </section>
      );
    if (id === "E3")
      return (
        <PrayerWheel wish={trip.wish} label={trip.wish === undefined ? "" : copy.E1[3 + trip.wish]} title={t[2]} hint={t[5]}
          done={() => next()} />
      );
    if (id.endsWith("_K"))
      return (
        <KnowledgeDialogue
          key={id}
          onPage={(p) => tm.action("page-" + p)}
          onDone={() => next()}
          pages={t[8].split("\n").map((line) => ({
            speaker: "หมวยเล่าให้ฟัง",
            title: zt(t[7]),
            text: line.replace(/^•\s*/, ""),
          }))}
        />
      );
    if (id.endsWith("_TICKET")) {
      const place = places.find((p) => id.startsWith(p))!;
      return (
        <>
          <p>{t[0]}</p>
          <div className="ff-ticket">
            {image(background(id))}
            <div className="ff-ticket-stub">
              <b>{t[3]}</b>
              <small lang="zh">{t[4]}</small>
              <span className="ff-ticket-seal" lang="zh" aria-hidden="true">{t[5]}</span>
            </div>
          </div>
          <h2>{zt(t[1])}</h2>
          <p>{t[2]}</p>
          {action("เก็บลงบัตร", () =>
            next(({ WANG: "C3", SUMMER: "C3", NANLUO: "SHICHAHAI_PRE", TSINGHUA: "SHICHAHAI_PRE", SHICHAHAI: "P3" } as const)[place], { tickets: [...trip.tickets, place] }),
          )}
        </>
      );
    }
    if (id === "G1")
      return (
        <section className="ff-panel ff-howto">
          <GoldCorners small />
          <h2>{zt(t[1])}</h2>
          <div className="ff-row ff-guide">
            {[3, 7, 11, 15, 19].map((k, i) => (
              <div key={i} className="ff-paper">
                <i className="ff-step-no">{i + 1}</i>
                {image(22 + i)}
                <b>{t[k]}</b>
                {zt(t[k + 1])}
                <small>{t[k + 2]}</small>
              </div>
            ))}
          </div>
          <p>{zt(t.at(-1)!)}</p>
          {action("ไปห่อเกี๊ยว")}
        </section>
      );
    if (["F01", "F02", "G2_FREE"].includes(id)) {
      const free = id === "G2_FREE",
        recipe = id === "F01" ? [0, 1] : [2, 8];
      const labels = Array.from({ length: 9 }, (_, i) => (i === 8 ? "ข้าวโพด" : t[4 + i * 2]));
      return (
        <section className="ff-panel">
          <GoldCorners />
          <h2>{t[1]}</h2>
          <p>{t[2]}</p>
          <div className="ff-row ff-food">
            {labels.map((s, i) => (
              <button
                key={s}
                disabled={wrong}
                className="ff-paper"
                aria-pressed={picked.includes(i)}
                onClick={() => {
                  const zh = i === 8 ? "玉米" : t[5 + i * 2];
                  listen(zh, "food" + i);
                  toggle(i);
                }}
              >
                {image(27 + i)}
                {s}
                <Zh zh={i === 8 ? "玉米" : t[5 + i * 2]} py={pinyinFor(i === 8 ? "玉米" : t[5 + i * 2]) ?? ""} inline size="sm" />
              </button>
            ))}
            <div className="ff-plate" aria-live="polite">
              {/* On the wrapper every ingredient is already minced or chopped. */}
              <div>{picked.map((i) => <span key={i} className="ff-chopped" style={{ backgroundImage: `url(${chopped[i]})` }} />)}</div>
              {picked.map((i) => labels[i]).join(" · ") || "ยังไม่ได้เลือกวัตถุดิบ"}
            </div>
          </div>
          <div className="ff-row">
            {help(free ? t[22] : questions[id === "F01" ? 5 : 6].reason)}
            {!wrong &&
              action(
                t[23],
                () =>
                  free
                    ? next("WRAP1", { filling: picked })
                    : check(picked.length === 2 && recipe.every((i) => picked.includes(i))),
                !picked.length,
              )}
          </div>
        </section>
      );
    }
    if (id.startsWith("WRAP")) {
      const step = +id.slice(-1);
      return (
        <WrapStep
          key={id}
          step={step}
          trip={trip}
          filling={trip.filling}
          tm={tm}
          back={step > 1 ? () => next(step === 5 ? "WRAP4" : screens[n - 1]) : undefined}
          next={() =>
            step === 5 ? next(trip.filling.some((v) => v >= 5 && v <= 7) ? "G4" : "G5") : next()
          }
        />
      );
    }
    if (id === "G4")
      return (
        <div className="ff-panel">
          <h2>{t[1]}</h2>
          <GoldCorners />
          <span className="ff-image" style={{ backgroundImage: `url(${dumpling(trip.filling, "cut") ?? "/figma/dumpling/result-bad.webp"})` }} />
          <p>{t[2]}</p>
          <p>{t[5]}</p>
          <div className="ff-row">
            {action(t[6], () => next("L05"))}
            {action(t[7], () => next("G2_FREE"))}
          </div>
        </div>
      );
    if (id === "G5")
      return (
        <>
          <h2>{zt(t[0])}</h2>
          <span className="ff-image" style={{ backgroundImage: "url(/figma/dumpling/result-good.webp)" }} />
          <p>{zt(t[1])}</p>
          <p>{zt(t[2])}</p>
          {action(t[3])}
        </>
      );
    if (id === "POST_START")
      return (
        <Notice title={t[0]} text={t[1]}>
          {action(t[2])}
        </Notice>
      );
    const score = (values: number[]) => values.filter((v, i) => v === questions[i].correct).length;
    return (
      <>
        <p className="ff-card-kicker">{t[0]}</p>
        <div className="ff-result-token">
          <GoldenBloom />
          <TitleToken title={trip.title ?? 0} swing />
        </div>
        <h1>{t[1]}</h1>
        <p>
          ก่อนเดินทาง {score(trip.pre)} / 10 · ภารกิจ {Object.values(trip.results).filter((r) => r.passed).length} / 10
          · หลังเดินทาง {score(trip.post)} / 10
        </p>
        {action(t[3])}
      </>
    );
  }
  const art = sceneArt(id);
  // Screens whose own panel already carries the gold corners do not repeat them on the stage.
  const framed = !tutorials[id] && !/^(PRE|POST\d|REVIEW|WRAP|L\d|F0|G2|G4|D1|E1|E2|E3)/.test(id);
  return (
    <div
      data-screen={id}
      data-art={art?.on}
      className={"ff-stage " + (movie ? "ff-play" : reward ? "ff-glow" : "")}
      style={{
        backgroundImage: reward || movie ? undefined : "url(" + path(background(id)) + ")",
        ...(art && { "--scene-art": `url(${art.src})`, "--scene-art-opacity": art.opacity }),
      } as React.CSSProperties}
    >
      {render()}
      {art?.on === "stage" && <span className="ff-art" aria-hidden="true" />}
      {framed && <GoldCorners small={movie} />}
    </div>
  );
}
