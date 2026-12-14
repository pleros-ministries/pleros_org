import type { PastorSummary, RegionWithPastor } from "@/lib/db/queries/pastor-followups";

import { AdminSection, AdminTable, Banner, PastorSelect } from "./admin-table";

const columns = ["Region", "Enrollees", "Pastor", "Bulk assign"];

function RegionRow({
  region,
  pastors,
  disabled,
  onChangePastor,
  onBulkAssign,
}: {
  region: RegionWithPastor;
  pastors: PastorSummary[];
  disabled: boolean;
  onChangePastor: (unitId: number, pastorUserId: string | null) => void;
  onBulkAssign: (unitId: number, pastorUserId: string) => void;
}) {
  const cannotBulkAssign = !region.pastorUserId || region.enrolleeCount === 0;
  return (
    <tr>
      <td className="px-4 py-3">
        <p className="font-medium text-zinc-900">{region.unitName}</p>
      </td>
      <td className="px-4 py-3">{region.enrolleeCount}</td>
      <td className="px-4 py-3">
        <PastorSelect
          label="Regional pastor"
          value={region.pastorUserId}
          pastors={pastors}
          disabled={disabled}
          onChange={(pastorUserId) => onChangePastor(region.unitId, pastorUserId)}
        />
      </td>
      <td className="px-4 py-3">
        <button
          type="button"
          disabled={disabled || cannotBulkAssign}
          onClick={() =>
            region.pastorUserId && onBulkAssign(region.unitId, region.pastorUserId)
          }
          className="inline-flex h-7 items-center rounded-sm border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Assign all {region.enrolleeCount} enrollee
          {region.enrolleeCount === 1 ? "" : "s"} here
        </button>
      </td>
    </tr>
  );
}

export function RegionsSection({
  regions,
  pastors,
  notice,
  error,
  disabled,
  onChangePastor,
  onBulkAssign,
}: {
  regions: RegionWithPastor[];
  pastors: PastorSummary[];
  notice: string | null;
  error: string | null;
  disabled: boolean;
  onChangePastor: (unitId: number, pastorUserId: string | null) => void;
  onBulkAssign: (unitId: number, pastorUserId: string) => void;
}) {
  return (
    <AdminSection
      title="Regions"
      description={
        <>
          One pastor per region. Setting a pastor here also auto-assigns
          them to anyone who registers into this region from now on —
          &ldquo;Assign all&rdquo; backfills everyone already enrolled here.
        </>
      }
    >
      <Banner tone="notice">{notice}</Banner>
      <Banner tone="error">{error}</Banner>
      <AdminTable columns={columns} emptyText="No regions yet.">
        {regions.map((region) => (
          <RegionRow
            key={region.unitId}
            region={region}
            pastors={pastors}
            disabled={disabled}
            onChangePastor={onChangePastor}
            onBulkAssign={onBulkAssign}
          />
        ))}
      </AdminTable>
    </AdminSection>
  );
}
