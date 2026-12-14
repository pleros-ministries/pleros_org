import type { ReactNode } from "react";
import Link from "next/link";

import { ExpandButton } from "@/components/ppc/expandable-table-row";
import { MINISTRY_FIELDS, type MinistryNumbers } from "@/lib/community/ministry-report";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";

import { MemberActivityList } from "../report/member-activity-list";
import {
  linkClass,
  nextSort,
  tileClass,
  tileLabelClass,
  tileValueClass,
  type SortKey,
  type SortState,
} from "./helpers";

function ariaSort(sort: SortState, sortKey: SortKey) {
  if (sort.key !== sortKey) return "none";
  return sort.descending ? "descending" : "ascending";
}

function sortArrow(sort: SortState, sortKey: SortKey) {
  if (sort.key !== sortKey) return "";
  return sort.descending ? "▼" : "▲";
}

export function SortHeader({
  label,
  sortKey,
  sort,
  onSort,
  align = "right",
}: {
  label: string;
  sortKey: SortKey;
  sort: SortState;
  onSort: (sort: SortState) => void;
  align?: "left" | "right";
}) {
  const active = sort.key === sortKey;
  return (
    <th
      aria-sort={ariaSort(sort, sortKey)}
      className={`px-2 py-2 font-medium ${align === "right" ? "text-right" : "text-left"}`}
    >
      <button
        type="button"
        onClick={() => onSort(nextSort(sort, sortKey))}
        className={`inline-flex items-center gap-1 hover:text-zinc-900 ${
          active ? "font-semibold text-zinc-900" : ""
        }`}
      >
        {label}
        <span aria-hidden className="text-[0.6rem]">
          {sortArrow(sort, sortKey)}
        </span>
      </button>
    </th>
  );
}

/** One sortable header per ministry number. */
export function NumberSortHeaders({
  sort,
  onSort,
}: {
  sort: SortState;
  onSort: (sort: SortState) => void;
}) {
  return (
    <>
      {MINISTRY_FIELDS.map((field) => (
        <SortHeader key={field.key} label={field.short} sortKey={field.key} sort={sort} onSort={onSort} />
      ))}
    </>
  );
}

export function NumberCells({ row }: { row: MinistryNumbers | null }) {
  return (
    <>
      {MINISTRY_FIELDS.map((field) => (
        <td key={field.key} className="px-2 py-2 text-right tabular-nums">
          {row ? row[field.key] : "–"}
        </td>
      ))}
    </>
  );
}

export function NumberHeaders() {
  return (
    <>
      {MINISTRY_FIELDS.map((field) => (
        <th key={field.key} className="px-2 py-2 text-right font-medium">
          {field.short}
        </th>
      ))}
    </>
  );
}

/** The activities count, the reached total and every number, or dashes when nothing. */
export function CountCells({
  activities,
  reached,
  numbers,
  title,
}: {
  activities: ReactNode;
  reached: ReactNode;
  numbers: MinistryNumbers | null;
  /** The activities by kind, shown on hover. */
  title?: string;
}) {
  return (
    <>
      <td className="px-2 py-2 text-right tabular-nums" title={title}>
        {activities}
      </td>
      <td className="px-2 py-2 text-right font-medium tabular-nums">{reached}</td>
      <NumberCells row={numbers} />
    </>
  );
}

/** A name or date that opens another view of the page. */
export function LinkCell({
  href,
  className = "px-2",
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <td className={`whitespace-nowrap ${className} py-2 font-medium`}>
      <Link href={href} scroll={false} className={linkClass}>
        {children}
      </Link>
    </td>
  );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-6 text-center text-zinc-500">
        {children}
      </td>
    </tr>
  );
}

/** A row that opens to the activities behind it, when there are any. */
export function ExpandableActivityRow({
  logged,
  open,
  detailId,
  label,
  onToggle,
  colSpan,
  activities,
  children,
}: {
  logged: boolean;
  open: boolean;
  detailId: string;
  label: string;
  onToggle: () => void;
  colSpan: number;
  activities: MemberActivity[];
  children: ReactNode;
}) {
  return (
    <>
      <tr className={logged ? "" : "text-zinc-400"}>
        {children}
        <td className="px-2 py-1 text-right">
          {logged ? (
            <ExpandButton expanded={open} controls={detailId} label={label} onToggle={onToggle} />
          ) : null}
        </td>
      </tr>
      {open ? (
        <tr id={detailId} className="bg-zinc-50/60">
          <td colSpan={colSpan} className="px-3 py-2.5">
            <MemberActivityList activities={activities} />
          </td>
        </tr>
      ) : null}
    </>
  );
}

export function Tiles({
  leading,
  totals,
}: {
  leading: Array<{ label: string; value: number; sub?: string }>;
  totals: MinistryNumbers;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {leading.map((tile) => (
        <div key={tile.label} className={tileClass}>
          <span className={tileLabelClass}>{tile.label}</span>
          <span className={tileValueClass}>
            {tile.value}
            {tile.sub ? (
              <span className="text-xs font-normal text-zinc-400"> {tile.sub}</span>
            ) : null}
          </span>
        </div>
      ))}
      {MINISTRY_FIELDS.map((field) => (
        <div key={field.key} className={tileClass}>
          <span className={tileLabelClass}>{field.short}</span>
          <span className={tileValueClass}>{totals[field.key]}</span>
        </div>
      ))}
    </div>
  );
}

/** A section heading with a quieter note after it. */
export function SectionHeading({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <h2 className="ppc-heading text-sm font-semibold text-zinc-900">
      {children}
      {note ? <span className="font-normal text-zinc-500">{note}</span> : null}
    </h2>
  );
}
