import Link from "next/link";

import type { PastorSummary } from "@/lib/db/queries/pastor-followups";

import { AdminSection, AdminTable, PersonCell } from "./admin-table";
import { latestOf, relativeTime } from "./format";

const columns = ["Pastor", "Assigned", "Contacted", "Reviewed", "Last activity"];

function PastorActivityRow({ pastor }: { pastor: PastorSummary }) {
  return (
    <tr>
      <PersonCell
        name={
          <Link
            href={`/admin/my-enrollees?pastorId=${pastor.id}`}
            className="font-medium text-zinc-900 hover:underline"
          >
            {pastor.name}
          </Link>
        }
        detail={pastor.email}
      />
      <td className="px-4 py-3">{pastor.assignedCount}</td>
      <td className="px-4 py-3">{pastor.contactedCount}</td>
      <td className="px-4 py-3">{pastor.reviewedCount}</td>
      <td className="px-4 py-3">
        {relativeTime(latestOf(pastor.lastContactedAt, pastor.lastReviewedAt))}
      </td>
    </tr>
  );
}

export function PastorActivitySection({ pastors }: { pastors: PastorSummary[] }) {
  return (
    <AdminSection title="Pastor activity">
      <AdminTable columns={columns} emptyText="No pastors yet. Invite one from Staff.">
        {pastors.map((pastor) => (
          <PastorActivityRow key={pastor.id} pastor={pastor} />
        ))}
      </AdminTable>
    </AdminSection>
  );
}
