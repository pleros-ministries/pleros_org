"use client";

import { useState } from "react";
import Link from "next/link";

import type { UnitWithCounts } from "@/lib/db/queries/community-units";
import {
  updateUnitStatus,
  updateUnitTelegramUrl,
} from "@/app/admin/_actions/community-actions";

import type { RunAction } from "./helpers";
import { TextButton } from "./parts";

const COLUMNS = ["Group", "Members", "Pastor", "Leader", "Telegram", "Status"];

export function LocationGroupsTable({
  units,
  pending,
  run,
}: {
  units: UnitWithCounts[];
  pending: boolean;
  run: RunAction;
}) {
  return (
    <>
      <h2 className="ppc-heading text-sm font-semibold text-zinc-900">
        Location groups ({units.length})
      </h2>
      <div className="overflow-x-auto rounded-sm border border-zinc-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-50 text-zinc-500">
            <tr>
              {COLUMNS.map((column) => (
                <th key={column} className="px-3 py-2 font-medium">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {units.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-zinc-500">
                  No units yet. Run the backfill to create them from enrolments.
                </td>
              </tr>
            ) : (
              units.map((unit) => (
                <UnitRow key={unit.id} unit={unit} pending={pending} run={run} />
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** One group; archiving or restoring acts on this group alone. */
function UnitRow({
  unit,
  pending,
  run,
}: {
  unit: UnitWithCounts;
  pending: boolean;
  run: RunAction;
}) {
  const active = unit.status === "active";
  return (
    <tr className={unit.status === "archived" ? "opacity-50" : ""}>
      <td className="px-3 py-2 font-medium text-zinc-900">
        <Link
          href={`/dashboard/community/unit/${unit.id}`}
          className="text-[var(--color-brand-blue)] underline underline-offset-2"
        >
          {unit.name}
        </Link>
      </td>
      <td className="px-3 py-2">{unit.memberCount}</td>
      <td className="px-3 py-2">{unit.pastorName ?? "Not assigned"}</td>
      <td className="px-3 py-2">{unit.leaderName ?? "—"}</td>
      <td className="px-3 py-2">
        <TelegramCell
          current={unit.telegramUrl}
          disabled={pending}
          onSave={(url) =>
            run(
              () => updateUnitTelegramUrl({ unitId: unit.id, telegramUrl: url }),
              "Telegram link saved.",
            )
          }
        />
      </td>
      <td className="px-3 py-2">
        <TextButton
          disabled={pending}
          onClick={() =>
            run(
              () =>
                updateUnitStatus({
                  unitId: unit.id,
                  status: active ? "archived" : "active",
                }),
              active ? "Archived." : "Restored.",
            )
          }
        >
          {active ? "Archive" : "Restore"}
        </TextButton>
      </td>
    </tr>
  );
}

function TelegramCell({
  current,
  disabled,
  onSave,
}: {
  current: string | null;
  disabled: boolean;
  onSave: (url: string) => void;
}) {
  const [value, setValue] = useState(current ?? "");
  const dirty = value !== (current ?? "");
  return (
    <span className="flex items-center gap-1.5">
      <input
        type="url"
        value={value}
        placeholder="https://t.me/…"
        aria-label="Telegram link"
        onChange={(event) => setValue(event.target.value)}
        className="h-7 w-44 rounded-sm border border-zinc-200 px-2 text-xs"
      />
      {dirty ? (
        <TextButton disabled={disabled} onClick={() => onSave(value)}>
          Save
        </TextButton>
      ) : null}
    </span>
  );
}
