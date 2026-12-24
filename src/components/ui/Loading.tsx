/** Three quiet dots and one line of text. It appears after a short wait, so a fast load never flashes. */
export function Loading({ children = "กำลังโหลดความคืบหน้า…" }: { children?: string }) {
  return (
    <div className="loading-state" role="status">
      <Dots />
      <p>{children}</p>
    </div>
  );
}

export function Dots() {
  return (
    <span className="loading-dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}
