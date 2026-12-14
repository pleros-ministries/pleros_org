import { getMonthLabel, type PrayerWatchCalendarCell } from "@/lib/prayer-watch";
import { cn } from "@/lib/utils";
import { panel, sectionTitleText } from "@/components/dashboard/shared/ui";

import { cellClasses, WEEKDAY_LABELS } from "./helpers";

const LEGEND = [
  { label: "Attended", swatch: "bg-[var(--color-brand-green)]" },
  { label: "Missed", swatch: "bg-[rgba(6,16,86,0.06)]" },
  { label: "Upcoming", swatch: "bg-[rgba(6,16,86,0.03)]" },
];

function DayCell({
  cell,
  onOpen,
}: {
  cell: PrayerWatchCalendarCell;
  onOpen: (dateKey: string) => void;
}) {
  return (
    <button
      type="button"
      disabled={!cell.inCurrentMonth || cell.state === "future"}
      onClick={() => onOpen(cell.dateKey)}
      aria-label={`${cell.dateKey}: ${cell.state}`}
      className={cn(
        "flex aspect-square items-center justify-center rounded-[var(--radius-sm)] border text-[0.8125rem] font-medium transition-colors disabled:cursor-not-allowed",
        cell.isToday && "ring-2 ring-[var(--color-brand-blue)] ring-offset-1",
        cellClasses(cell),
      )}
    >
      {cell.inCurrentMonth ? cell.day : ""}
    </button>
  );
}

export function PrayerWatchCalendarPanel({
  year,
  month,
  cells,
  daysLogged,
  onOpenDate,
}: {
  year: number;
  month: number;
  cells: PrayerWatchCalendarCell[];
  daysLogged: number;
  onOpenDate: (dateKey: string) => void;
}) {
  return (
    <div className={cn(panel, "p-4 sm:p-5")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={sectionTitleText}>
          {getMonthLabel(year, month)}
        </p>
        <span className="rounded-full bg-(--color-brand-sky-soft) px-2.5 py-0.5 text-[12px] font-medium text-(--color-brand-blue)">
          {daysLogged} day{daysLogged === 1 ? "" : "s"} logged
        </span>
      </div>

      <div className="mt-5 grid grid-cols-7 gap-2 text-center sm:gap-2.5">
        {WEEKDAY_LABELS.map((label) => (
          <span
            key={label}
            className="text-[0.6875rem] font-medium uppercase tracking-[0.04em] text-[var(--color-text-muted)]"
          >
            {label.slice(0, 3)}
          </span>
        ))}

        {cells.map((cell) => (
          <DayCell key={cell.dateKey} cell={cell} onOpen={onOpenDate} />
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4 text-[0.75rem] text-[var(--color-text-muted)]">
        {LEGEND.map(({ label, swatch }) => (
          <span key={label} className="inline-flex items-center gap-1.5">
            <span className={cn("size-3 rounded-[0.2rem]", swatch)} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
