/**
 * Golden radial bloom: a small warm core that brightens, widens and fades out from the centre (one shot),
 * or a slow "breathing" glow for long-lived backgrounds. Opacity + transform only, never blocks input.
 */
export function GoldenBloom({ mode = "burst", className = "" }: { mode?: "burst" | "breathe"; className?: string }) {
  return (
    <span className={`golden-bloom golden-bloom-${mode} ${className}`.trim()} aria-hidden="true">
      <i />
      <i />
    </span>
  );
}

/** A few small sparks drifting outwards; decorative. */
export function Sparkles({ count = 14, className = "" }: { count?: number; className?: string }) {
  return (
    <span className={`sparkles ${className}`.trim()} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{ "--a": `${(360 / count) * i}deg`, "--d": `${(i % 3) * 120}ms` } as React.CSSProperties} />
      ))}
    </span>
  );
}
