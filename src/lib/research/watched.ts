export type WatchedSpan = { from_ms: number; to_ms: number; duration_ms: number; media_duration_ms: number };

export function extendWatchedSpan(span: WatchedSpan | null, from: number, to: number, elapsed: number, total: number) {
  const delta = to - from;
  if (elapsed <= 0 || elapsed > 1500 || delta <= 0 || delta > elapsed + 350 || to > total) return null;
  if (span && (Math.abs(span.to_ms - from) > 1 || span.media_duration_ms !== total)) return null;
  return { from_ms: span?.from_ms ?? from, to_ms: to, duration_ms: (span?.duration_ms ?? 0) + Math.min(elapsed, delta), media_duration_ms: total };
}
