"use client";

import { useMemo, useState } from "react";

import type {
  PastorSummary,
  SogpEnrolleeForAssignment,
} from "@/lib/db/queries/pastor-followups";

import {
  AdminSectionFrame,
  AdminTable,
  Banner,
  PastorSelect,
  PersonCell,
  SectionHeading,
} from "./admin-table";
import { filterEnrollees } from "./format";

const columns = ["Enrollee", "Cohort", "WhatsApp", "Pastor"];

function FilterToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-1.5">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  );
}

function EnrolleeRow({
  item,
  pastors,
  disabled,
  onAssign,
}: {
  item: SogpEnrolleeForAssignment;
  pastors: PastorSummary[];
  disabled: boolean;
  onAssign: (enrollmentId: number, pastorUserId: string | null) => void;
}) {
  return (
    <tr>
      <PersonCell
        name={<p className="font-medium text-zinc-900">{item.name}</p>}
        detail={
          <>
            {item.email} · {item.phone}
          </>
        }
      />
      <td className="px-4 py-3">{item.cohortTitle}</td>
      <td className="px-4 py-3">
        {item.whatsappConsent ? "Opted in" : "Not opted in"}
      </td>
      <td className="px-4 py-3">
        <PastorSelect
          label="Pastor"
          value={item.pastorUserId}
          pastors={pastors}
          disabled={disabled}
          onChange={(pastorUserId) => onAssign(item.enrollmentId, pastorUserId)}
        />
      </td>
    </tr>
  );
}

export function EnrolleesSection({
  enrollees,
  pastors,
  error,
  disabled,
  onAssign,
}: {
  enrollees: SogpEnrolleeForAssignment[];
  pastors: PastorSummary[];
  error: string | null;
  disabled: boolean;
  onAssign: (enrollmentId: number, pastorUserId: string | null) => void;
}) {
  const [search, setSearch] = useState("");
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);
  const [whatsappOnly, setWhatsappOnly] = useState(false);

  const filtered = useMemo(
    () => filterEnrollees(enrollees, { search, onlyUnassigned, whatsappOnly }),
    [enrollees, search, onlyUnassigned, whatsappOnly],
  );

  return (
    <AdminSectionFrame>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3">
        <div>
          <SectionHeading
            title="SOGP enrollees"
            description={
              <>
                Assign a pastor to any enrollee — WhatsApp opt-in only decides
                which contact button they see.
              </>
            }
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <input
            aria-label="Search name, email or phone"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, phone…"
            className="h-8 rounded-sm border border-zinc-200 px-2.5"
          />
          <FilterToggle
            label="Unassigned only"
            checked={onlyUnassigned}
            onChange={setOnlyUnassigned}
          />
          <FilterToggle
            label="WhatsApp only"
            checked={whatsappOnly}
            onChange={setWhatsappOnly}
          />
        </div>
      </div>

      <Banner tone="error">{error}</Banner>

      <AdminTable columns={columns} emptyText="No enrollees match.">
        {filtered.map((item) => (
          <EnrolleeRow
            key={item.enrollmentId}
            item={item}
            pastors={pastors}
            disabled={disabled}
            onAssign={onAssign}
          />
        ))}
      </AdminTable>
    </AdminSectionFrame>
  );
}
