"use client";

import { useEffect, useRef, useState } from "react";
import { deliverMovieEvents, type DeliveryState } from "@/lib/movie-data/outbox";

export function ResponseDelivery({ playerId }: { playerId: string }) {
  const [state, setState] = useState<DeliveryState>("idle");
  const delivery = useRef<ReturnType<typeof deliverMovieEvents> | null>(null);
  useEffect(() => {
    const current = deliverMovieEvents(playerId, setState);
    delivery.current = current;
    return () => current.stop();
  }, [playerId]);

  return <aside className={state === "failed" ? "response-delivery" : "sr-only"} aria-label="สถานะการบันทึกคำตอบ">
    <p role="status">{state === "pending" ? "กำลังส่งคำตอบ" : state === "saved" ? "บันทึกคำตอบแล้ว"
      : state === "failed" ? "คำตอบบางรายการยังไม่ได้บันทึก" : ""}</p>
    {state === "failed" && <button type="button" onClick={() => delivery.current?.retry()}>ลองส่งอีกครั้ง</button>}
  </aside>;
}
