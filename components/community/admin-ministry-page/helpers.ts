import { ALL_ACTIVITY_KINDS, type ActivityKind } from "@/lib/community/ministry-activities";
import {
  MINISTRY_FIELDS,
  activityLines,
  totalReached,
  type DayActivity,
  type MinistryFieldKey,
  type MinistryNumbers,
} from "@/lib/community/ministry-report";
import type {
  DayActivitySummary,
  MemberActivity,
} from "@/lib/db/queries/ministry-activities";

export type AdminMinistryMember = {
  userId: string;
  name: string;
  unitName: string | null;
  /** One entry per day of the range, newest first. */
  days: Array<{
    dateKey: string;
    activities: MemberActivity[];
    activity: DayActivitySummary | null;
  }>;
};

export type PageParams = {
  date: string;
  from: string;
  to: string;
  unitId: number | null;
  member?: string | null;
};

/** Goes to the page with some of its params changed. */
export type GoTo = (next: Partial<PageParams>) => void;

const BASE = "/admin/ministry";

/** Columns every table shows: one per ministry number. */
export const columns = MINISTRY_FIELDS.length;

export const controlClass =
  "h-8 rounded-sm border border-zinc-200 bg-white px-2 text-xs text-zinc-700";
export const linkClass = "text-[var(--color-brand-blue)] underline underline-offset-2";
export const tileClass = "grid gap-0.5 rounded-sm border border-zinc-200 bg-white p-3";
export const tileLabelClass =
  "text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-zinc-400";
export const tileValueClass = "ppc-heading text-base font-semibold text-zinc-900";

export function hrefFor(params: PageParams): string {
  const search = new URLSearchParams({
    date: params.date,
    from: params.from,
    to: params.to,
  });
  if (params.unitId != null) search.set("unit", String(params.unitId));
  if (params.member) search.set("member", params.member);
  return `${BASE}?${search.toString()}`;
}

/** The `&unit=` suffix the exports take, or nothing for every group. */
export function exportUnitParam(unitId: number | null): string {
  return unitId != null ? `&unit=${unitId}` : "";
}

/** The areas with something recorded that day, e.g. "Bible reading · Prayer Watch". */
export function activitySummary(activity: DayActivity): string {
  const done = activityLines(activity).filter((line) => line.detail !== null);
  return done.length > 0 ? done.map((line) => line.label).join(" · ") : "—";
}

export function activityTitle(activity: DayActivity): string {
  return activityLines(activity)
    .map((line) => `${line.label}: ${line.detail ?? "nothing recorded"}`)
    .join("\n");
}

export function rangeActivity(activity: DayActivitySummary | null): string {
  if (!activity) return "—";
  const done = [
    activity.bible ? "Bible reading" : null,
    activity.prayerWatch ? "Prayer Watch" : null,
    activity.sogp ? "SOGP" : null,
    activity.podcastEpisodes > 0 ? "Podcast" : null,
    activity.videos ? "Video series" : null,
  ].filter(Boolean);
  return done.length > 0 ? done.join(" · ") : "—";
}

/** "Evangelism 12 · Discipleship 4", leaving out kinds with nothing. */
export function kindSummary(byKind: Record<ActivityKind, number>): string {
  const parts = ALL_ACTIVITY_KINDS.filter((kind) => byKind[kind.key] > 0).map(
    (kind) => `${kind.label} ${byKind[kind.key]}`,
  );
  return parts.length > 0 ? parts.join(" · ") : "No activities";
}

export function sumKinds(rows: Array<{ byKind: Record<ActivityKind, number> }>) {
  const total = {} as Record<ActivityKind, number>;
  for (const kind of ALL_ACTIVITY_KINDS) {
    total[kind.key] = rows.reduce((sum, row) => sum + row.byKind[kind.key], 0);
  }
  return total;
}

/** How many of a list of activities are of each kind. */
export function countKinds(activities: Array<{ kind: ActivityKind }>) {
  const total = {} as Record<ActivityKind, number>;
  for (const kind of ALL_ACTIVITY_KINDS) {
    total[kind.key] = activities.filter((activity) => activity.kind === kind.key).length;
  }
  return total;
}

// ─── Sorting ───────────────────────────────────────────────────────────────

export type SortKey = "label" | "days" | "members" | "activities" | "reached" | MinistryFieldKey;
export type SortState = { key: SortKey; descending: boolean };

type SortableRow = MinistryNumbers & {
  activities: number;
  days?: number;
  members?: number;
};

function sortValue(row: SortableRow, label: string, key: SortKey): number | string {
  if (key === "label") return label;
  if (key === "days") return row.days ?? 0;
  if (key === "members") return row.members ?? 0;
  if (key === "activities") return row.activities;
  if (key === "reached") return totalReached(row);
  return row[key];
}

/** Sorts rows by a column; `labelOf` supplies the text column (name or date). */
export function sortRows<T extends SortableRow>(
  rows: T[],
  sort: SortState,
  labelOf: (row: T) => string,
): T[] {
  return [...rows].sort((a, b) => {
    const left = sortValue(a, labelOf(a), sort.key);
    const right = sortValue(b, labelOf(b), sort.key);
    const order =
      typeof left === "string" && typeof right === "string"
        ? left.localeCompare(right)
        : Number(left) - Number(right);
    // Ties fall back to the text column so the order is stable.
    const settled = order !== 0 ? order : labelOf(a).localeCompare(labelOf(b));
    return sort.descending ? -settled : settled;
  });
}

/** The next sort after a header is clicked. */
export function nextSort(sort: SortState, sortKey: SortKey): SortState {
  const active = sort.key === sortKey;
  return {
    key: sortKey,
    // A fresh column starts with the biggest numbers first; names start A to Z.
    descending: active ? !sort.descending : sortKey !== "label",
  };
}
