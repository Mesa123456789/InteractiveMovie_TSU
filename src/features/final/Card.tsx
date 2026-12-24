import { useState } from "react";
import type { Trip } from "./progress";
import { copy } from "./content";
import { cardLevel, earnedTitles, levels, stamps as stampList, titles } from "@/components/traveler/TravelerCard";
import { box } from "./Stage";

/** X2 · save or share the finished card (Figma 766:9872). The 9:16 picture never carries the player's ID. */
export function ShareCard({ trip, name }: { trip: Trip; name: string }) {
  const [error, setError] = useState(false);
  const level = cardLevel(trip);
  const title = earnedTitles(trip).map((i) => titles[i]).join(" · ");
  const stamps = stampList.map((s) => s.zh + " " + s.th);
  const tickets = trip.tickets.map((id) => copy[id + "_TICKET"][3]);
  async function exportCard(share: boolean) {
    setError(false);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d")!;
      const bg = new Image();
      bg.src = "/figma/card/lv4.webp";
      await bg.decode();
      ctx.fillStyle = "#170f09";
      ctx.fillRect(0, 0, 1080, 1920);
      ctx.drawImage(bg, 40, 550, 1000, 625);
      ctx.textAlign = "center";
      ctx.fillStyle = "#f5dfac";
      [
        "ร่วมค้นพบไปกับหมวย",
        "北京 BEIJING",
        "บัตรนักเดินทาง",
        name,
        title,
        "Lv." + level + " " + levels[level - 1],
        stamps.join("   "),
        ...tickets,
        trip.completed ?? "",
      ].forEach((s, i) => {
        ctx.font = (i === 3 ? 76 : 44) + "px 'Noto Sans Thai Variable', 'Noto Sans SC', sans-serif";
        ctx.fillText(s, 540, [320, 415, 680, 825, 920, 1000, 1090, 1330, 1410, 1490, 1640][i], 880);
      });
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
      if (!blob) throw Error();
      const file = new File([blob], "beijing.png", { type: "image/png" });
      if (share && navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setError(true);
    }
  }
  return (
    <>
      <button className="action secondary pf-at pf-btn" style={box(900, 420, 200, 56)} onClick={() => exportCard(false)}>
        บันทึกภาพ
      </button>
      <button className="action primary pf-at pf-btn" style={box(900, 496, 200, 56)} onClick={() => exportCard(true)}>
        แชร์สตอรี่
      </button>
      <p className="pf-at pf-muted" role={error ? "alert" : undefined} style={box(900, 570, undefined, undefined, 15)}>
        {error ? "บันทึกภาพไม่สำเร็จ โปรดลองอีกครั้ง" : "ภาพแชร์ 9:16 · ไม่แสดง ID ผู้เล่น"}
      </p>
    </>
  );
}
