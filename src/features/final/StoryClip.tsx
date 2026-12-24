"use client";

import { Subtitle } from "@/components/ui/Subtitle";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Captions, Maximize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { asset, shotAsset } from "@/data/asset-mapping";
import { clock, createTimeline, position } from "@/engine/playback-controller";
import type { Shot } from "@/types/movie";
import { speak } from "./Film";

/** Time without input before the controls and the cursor hide. */
const restMs = 2500;

/**
 * Plays the real story shots for one film screen of the journey (Figma "P1 · เปิดคลิปร้านอาหาร"):
 * full-bleed picture, subtitle pill, gold timeline and round jade controls. Advances when the clip ends.
 */
export function StoryClip({ shots, caption, advance }: { shots: readonly Shot[]; caption: string; advance: () => void }) {
  const [durations, setDurations] = useState<Record<string, number>>({});
  const timeline = useMemo(() => createTimeline(shots, durations), [shots, durations]);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [subtitles, setSubtitles] = useState(() => sessionStorage.getItem("muay-cc") !== "off");
  const [sound, setSound] = useState(() => sessionStorage.getItem("muay-audio") !== "off");
  // Like any film player: the controls and the cursor leave together after a short rest, and come back on any input.
  const [idle, setIdle] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const done = useRef(false);
  const entry = position(timeline.entries, time);
  const shot = entry?.shot;
  const source = shot && shotAsset(shot);
  const isVideo = source?.kind === "video";
  const last = !!entry && entry === timeline.entries.at(-1);
  const line = shot?.subtitles?.th ?? (last || !shots.length ? caption : undefined);
  const chinese = caption.includes(" · ") ? caption.split(" · ")[0] : "";
  const total = Math.max(timeline.total, shots.length ? 0 : 4);

  function finish() {
    if (done.current) return;
    done.current = true;
    advance();
  }

  // Stills (and clips with no shots yet) run on a clock; video drives time itself.
  useEffect(() => {
    if (!playing || isVideo) return;
    let frame = 0;
    let before = performance.now();
    const tick = (now: number) => {
      const step = (now - before) / 1000;
      before = now;
      setTime((t) => Math.min(total, t + step));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, isVideo, total]);

  useEffect(() => {
    if (time >= total - 0.001) finish();
  });

  useEffect(() => {
    if (!playing) return;
    let timer = window.setTimeout(() => setIdle(true), restMs);
    let x = -1;
    let y = -1;
    const wake = (e: Event) => {
      if (e.type === "pointermove") {
        // Browsers also send a move when the page changes under a resting mouse; that must not bring the controls back.
        const { screenX, screenY } = e as PointerEvent;
        const rested = screenX === x && screenY === y;
        x = screenX;
        y = screenY;
        if (rested) return;
      }
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), restMs);
    };
    const inputs = ["pointermove", "pointerdown", "keydown"] as const;
    inputs.forEach((name) => window.addEventListener(name, wake));
    return () => {
      window.clearTimeout(timer);
      inputs.forEach((name) => window.removeEventListener(name, wake));
      setIdle(false);
    };
  }, [playing]);

  useEffect(() => {
    const element = video.current;
    if (!element || !entry || !shot) return;
    const local = (shot.startTime ?? 0) + (time - entry.start);
    if (Math.abs(element.currentTime - local) > 0.35) element.currentTime = local;
    if (playing) void element.play().catch(() => setPlaying(false));
    else element.pause();
    // Only resync when the shot or play state changes, not on every tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shot?.id, playing]);

  useEffect(() => {
    if (last && playing && sound && chinese) speak(chinese);
    return () => window.speechSynthesis?.cancel();
  }, [last, playing, sound, chinese]);

  const audio = asset(shot?.audioAssetId, "audio");
  const played = total ? Math.min(1, time / total) : 0;

  return (
    <section className="ff-clip" data-idle={idle || undefined} aria-label="คลิปเรื่องราว">
      <div className="ff-clip-picture" aria-hidden="true">
        <AnimatePresence initial={false}>
          {source && (
            <motion.div key={source.id + shot!.id} className="ff-clip-frame"
              initial={{ opacity: shot!.transition === "cut" ? 1 : 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: shot!.transition === "fade" ? 0.6 : shot!.transition === "dissolve" ? 0.34 : 0 }}>
              {isVideo ? (
                <video ref={video} src={source.src} playsInline muted={!sound}
                  onLoadedMetadata={(e) => setDurations((d) => ({ ...d, [shot!.id]: e.currentTarget.duration }))}
                  onTimeUpdate={(e) => entry && setTime(entry.start + e.currentTarget.currentTime - (shot!.startTime ?? 0))}
                  onEnded={() => entry && setTime(entry.start + entry.duration)} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={source.src} alt="" />
              )}
            </motion.div>
          )}
        </AnimatePresence>
        {audio && <audio src={audio.src} autoPlay={playing} muted={!sound} />}
      </div>
      <Subtitle className="ff-clip-subtitle" text={subtitles ? line : undefined} />
      <div className="ff-clip-controls">
        <input aria-label="ตำแหน่งรับชม" type="range" min={0} max={Math.round(total * 1000)} step={100}
          value={Math.round(time * 1000)} style={{ "--played": played * 100 + "%" } as React.CSSProperties}
          onChange={(e) => setTime(+e.target.value / 1000)} />
        <div className="ff-clip-buttons">
          <button aria-label={playing ? "หยุด" : "เล่น"} onClick={() => setPlaying(!playing)}>
            {playing ? <Pause /> : <Play />}
          </button>
          <span>{clock(time)} / {clock(total)}</span>
          <button aria-label="คำบรรยาย" aria-pressed={subtitles} onClick={() => {
            sessionStorage.setItem("muay-cc", subtitles ? "off" : "on");
            setSubtitles(!subtitles);
          }}><Captions /></button>
          <button aria-label="เสียง" aria-pressed={sound} onClick={() => {
            sessionStorage.setItem("muay-audio", sound ? "off" : "on");
            setSound(!sound);
          }}>{sound ? <Volume2 /> : <VolumeX />}</button>
          {typeof document !== "undefined" && document.fullscreenEnabled && (
            <button aria-label="เต็มจอ" onClick={() =>
              document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>
              <Maximize />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
