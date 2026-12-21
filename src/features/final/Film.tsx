import { useEffect, useState } from "react";
import { Captions, Maximize, Pause, Play, Volume2, VolumeX } from "lucide-react";

import { say } from "@/lib/zh-audio";

/** Kept for existing callers; every Chinese line goes through the shared voice in lib/zh-audio. */
export const speak = say;

// No approved clips or cut points in the repository. Follow its four-second still convention.
export function Film({ caption, advance }: { caption: string; advance: () => void }) {
  const [playing, play] = useState(true);
  const [time, seek] = useState(0);
  const [subtitles, show] = useState(() => sessionStorage.getItem("muay-cc") !== "off");
  const [sound, audio] = useState(() => sessionStorage.getItem("muay-audio") !== "off");
  const chinese = caption.includes(" · ") ? caption.split(" · ")[0] : "";
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => seek((t) => Math.min(4000, t + 100)), 100);
    return () => clearInterval(timer);
  }, [playing]);
  useEffect(() => {
    if (playing && sound && chinese) speak(chinese);
    return () => window.speechSynthesis?.cancel();
  }, [playing, sound, chinese]);
  useEffect(() => {
    if (time >= 4000) advance();
  }, [time, advance]);
  return (
    <section className="ff-film">
      {subtitles && <p>{caption}</p>}
      <input
        aria-label="ตำแหน่งรับชม"
        type="range"
        min={0}
        max={4000}
        value={time}
        onChange={(e) => seek(+e.target.value)}
      />
      <div className="ff-row">
        <button aria-label={playing ? "หยุด" : "เล่น"} onClick={() => play(!playing)}>
          {playing ? <Pause /> : <Play />}
        </button>
        <span>00:0{Math.floor(time / 1000)} / 00:04</span>
        <button
          aria-label="คำบรรยาย"
          aria-pressed={subtitles}
          onClick={() => {
            sessionStorage.setItem("muay-cc", subtitles ? "off" : "on");
            show(!subtitles);
          }}
        >
          <Captions />
        </button>
        {chinese && (
          <button
            aria-label="เสียง"
            onClick={() => {
              sessionStorage.setItem("muay-audio", sound ? "off" : "on");
              audio(!sound);
            }}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
        )}
        {document.fullscreenEnabled && (
          <button
            aria-label="เต็มจอ"
            onClick={() =>
              document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
            }
          >
            <Maximize />
          </button>
        )}
      </div>
    </section>
  );
}
