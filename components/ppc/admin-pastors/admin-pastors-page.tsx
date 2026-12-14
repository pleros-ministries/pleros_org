"use client";

import { PageHeader } from "@/components/ppc/page-header";
import type {
  AdminForPastorFlag,
  PastorSummary,
  RegionWithPastor,
  SogpEnrolleeForAssignment,
} from "@/lib/db/queries/pastor-followups";

import { AdminsSection } from "./admins-section";
import { EnrolleesSection } from "./enrollees-section";
import { PastorActivitySection } from "./pastor-activity-section";
import { RegionsSection } from "./regions-section";
import { usePastorActions } from "./use-pastor-actions";

export function AdminPastorsPage({
  pastors,
  enrollees,
  admins,
  regions,
}: {
  pastors: PastorSummary[];
  enrollees: SogpEnrolleeForAssignment[];
  admins: AdminForPastorFlag[];
  regions: RegionWithPastor[];
}) {
  const actions = usePastorActions();

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Pastors"
        description="Assign pastors to SOGP enrollees and track follow-up activity."
      />
      <PastorActivitySection pastors={pastors} />
      <AdminsSection
        admins={admins}
        error={actions.errorFor("admins")}
        disabled={actions.pending}
        onTogglePastor={actions.togglePastorFlag}
      />
      <RegionsSection
        regions={regions}
        pastors={pastors}
        notice={actions.notice}
        error={actions.errorFor("regions")}
        disabled={actions.pending}
        onChangePastor={actions.changeRegionPastor}
        onBulkAssign={actions.bulkAssign}
      />
      <EnrolleesSection
        enrollees={enrollees}
        pastors={pastors}
        error={actions.errorFor("enrollees")}
        disabled={actions.pending}
        onAssign={actions.assign}
      />
    </div>
  );
}
