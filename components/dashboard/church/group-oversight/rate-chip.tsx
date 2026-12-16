/**
 * The day's rate as one chip, "2/3 reported" (user, 16 December 2026), its
 * colour saying how complete it is: green when everyone's in, amber part-way,
 * red when no one has reported.
 */
const RATE_TONES = {
  all: { background: "#dcefe3", color: "#1f5a2e", dot: "#2c8a4b" },
  part: { background: "#fdf0dc", color: "#8a4b08", dot: "#e08a12" },
  none: { background: "#fde4e1", color: "#9b2c22", dot: "#d9483b" },
} as const;

/** The chip itself, for Structure and Reports alike. */
export function RateChip({ done, total }: { done: number; total: number }) {
  if (!total) return <span className="shrink-0 text-[12px] leading-4 text-(--color-community-muted)">No one yet</span>;
  const tone = RATE_TONES[done === total ? "all" : done ? "part" : "none"];
  return <span className="inline-flex h-5 shrink-0 items-center gap-1.5 rounded-[6px] px-2 text-[11.5px] leading-none font-medium tabular-nums whitespace-nowrap" style={{ background: tone.background, color: tone.color }}>
    <i className="size-1.5 rounded-full" style={{ background: tone.dot }} aria-hidden="true" />{done}/{total} reported
  </span>;
}
