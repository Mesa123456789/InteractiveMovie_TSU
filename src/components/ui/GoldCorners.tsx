/** Gold filigree corner from Figma (863:3740), mirrored to the four corners of the nearest positioned parent. */
export function GoldCorners({ small = false }: { small?: boolean }) {
  return (
    <span className="gold-corners" data-small={small || undefined} aria-hidden="true">
      <i /><i /><i /><i />
    </span>
  );
}
