"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { Trip } from "./progress";
import { useTrip } from "./useTrip";
import { Step, path, places } from "./Step";
import { TravelerCard } from "@/components/traveler/TravelerCard";
import { Loading } from "@/components/ui/Loading";
import { CompletionScreen, type Memory } from "@/components/ui/CompletionScreen";
import { useMovieStore } from "@/stores/useMovieStore";
import { episodes } from "@/data/episodes";
import { episodeSummaries } from "@/data/episode-summaries";
import { episodeStatuses } from "./episodes";
import { finishedBetween, isPast, resolveEntry, type Entry, type EntryRequest } from "./episode-entry";
import { wishArt } from "./Temple";
import type { EpisodeId } from "@/types/movie";

/** Screens that share one panel. Moving inside a set keeps the panel still and brings in only the new content. */
const panelSet = (screen?: string) => screen?.match(/^(PRE|POST|REVIEW|WRAP|L0)\d/)?.[1];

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

  const shown = trip?.screen;
  const [trail, setTrail] = useState<{ at?: string; from?: string }>({});
  if (shown && trail.at !== shown) setTrail({ at: shown, from: trail.at });
  const samePanel = !!panelSet(shown) && panelSet(shown) === panelSet(trail.from);

  // The button that was pressed leaves with its screen. Keyboard and screen reader users continue from the new one.
  const root = useRef<HTMLElement>(null);
  const covered = replayEnded || finished.length > 0;
  useEffect(() => {
    if (shown && document.activeElement === document.body) root.current?.focus({ preventScroll: true });
  }, [shown, covered]);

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
    <main className="ff" ref={root} tabIndex={-1} data-same-panel={samePanel || undefined} data-replay={replay ? replay.episode : undefined}>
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
        <Loading />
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
