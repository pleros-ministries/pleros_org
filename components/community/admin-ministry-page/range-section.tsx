import Link from "next/link";

import {
  daysInRange,
  ministryRangePresets,
  sumMinistryNumbers,
  totalReached,
} from "@/lib/community/ministry-report";
import { dateKeyLabel } from "@/lib/community/time";
import type { MinistryDayTotals } from "@/lib/db/queries/ministry-activities";

import {
  controlClass,
  exportUnitParam,
  hrefFor,
  kindSummary,
  linkClass,
  sumKinds,
  type GoTo,
  type PageParams,
} from "./helpers";
import { Tiles } from "./table-parts";

const fieldLabelClass = "grid gap-1 text-xs font-medium text-zinc-700";

function RangeControls({
  today,
  params,
  units,
  go,
}: {
  today: string;
  params: PageParams;
  units: Array<{ id: number; name: string }>;
  go: GoTo;
}) {
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className={fieldLabelClass}>
        From
        <input
          type="date"
          value={params.from}
          max={params.to}
          onChange={(event) => event.target.value && go({ from: event.target.value })}
          className={controlClass}
        />
      </label>
      <label className={fieldLabelClass}>
        To
        <input
          type="date"
          value={params.to}
          min={params.from}
          max={today}
          onChange={(event) => event.target.value && go({ to: event.target.value })}
          className={controlClass}
        />
      </label>
      <label className={fieldLabelClass}>
        Location group
        <select
          value={params.unitId ?? ""}
          onChange={(event) =>
            go({ unitId: event.target.value ? Number(event.target.value) : null })
          }
          className={controlClass}
        >
          <option value="">All groups</option>
          {units.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.name}
            </option>
          ))}
        </select>
      </label>
      <a
        href={`/api/admin/ministry/export?from=${params.from}&to=${params.to}${exportUnitParam(params.unitId)}`}
        className={`${controlClass} ml-auto inline-flex items-center font-medium`}
      >
        Export this range
      </a>
    </div>
  );
}

function RangePresets({ today, params }: { today: string; params: PageParams }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      {ministryRangePresets(today).map((preset) => {
        const active = preset.from === params.from && preset.to === params.to;
        return (
          <Link
            key={preset.label}
            href={hrefFor({ ...params, from: preset.from, to: preset.to })}
            scroll={false}
            className={active ? "font-semibold text-zinc-900" : linkClass}
          >
            {preset.label}
          </Link>
        );
      })}
      <span className="text-zinc-400">
        {dateKeyLabel(params.from)} to {dateKeyLabel(params.to)} ·{" "}
        {daysInRange(params.from, params.to)} days
      </span>
    </div>
  );
}

/** The range picker, its presets and export, and the range's totals. */
export function RangeSection({
  today,
  params,
  units,
  totalsByDay,
  go,
}: {
  today: string;
  params: PageParams;
  units: Array<{ id: number; name: string }>;
  totalsByDay: MinistryDayTotals[];
  go: GoTo;
}) {
  const rangeTotals = sumMinistryNumbers(totalsByDay);
  const rangeActivities = totalsByDay.reduce((sum, day) => sum + day.activities, 0);
  return (
    <section className="grid gap-3">
      <RangeControls today={today} params={params} units={units} go={go} />
      <RangePresets today={today} params={params} />
      <Tiles
        leading={[
          { label: "Activities", value: rangeActivities },
          { label: "Reached", value: totalReached(rangeTotals) },
        ]}
        totals={rangeTotals}
      />
      <p className="text-xs text-zinc-500">By kind: {kindSummary(sumKinds(totalsByDay))}</p>
    </section>
  );
}
