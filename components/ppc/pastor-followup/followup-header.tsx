"use client";

import Link from "next/link";

import { PageHeader } from "@/components/ppc/page-header";
import { ALL_PASTORS } from "@/lib/sogp/daily-participation";

export function FollowupHeader({
  showAll,
  isAdmin,
  pastorOptions,
  selectedPastorId,
  onPastorChange,
}: {
  showAll: boolean;
  isAdmin: boolean;
  pastorOptions: Array<{ id: string; name: string }>;
  selectedPastorId: string | null;
  onPastorChange: (pastorId: string) => void;
}) {
  return (
    <PageHeader
      title={showAll ? "All enrollees" : "My Enrollees"}
      description={
        showAll
          ? "Every SOGP enrollee. Tag Fullness members to filter and sort."
          : "Everyone assigned to you for follow-up."
      }
    >
      {isAdmin && pastorOptions.length > 0 ? (
        <select
          value={selectedPastorId ?? ALL_PASTORS}
          onChange={(event) => onPastorChange(event.target.value)}
          aria-label="Show enrollees for"
          className="h-8 max-w-[45vw] truncate rounded-sm border border-zinc-200 px-2 text-xs sm:max-w-xs"
        >
          <option value={ALL_PASTORS}>All enrollees</option>
          {pastorOptions.map((pastor) => (
            <option key={pastor.id} value={pastor.id}>
              {pastor.name}
            </option>
          ))}
        </select>
      ) : null}
    </PageHeader>
  );
}

const adminLinkClass = "inline-flex min-h-11 items-center text-sm text-(--color-brand-blue)";

export function AdminFollowupLinks() {
  return (
    <span className="flex flex-wrap gap-4">
      <Link href="/admin/follow-up" className={adminLinkClass}>
        Coordinator control centre
      </Link>
      <Link href="/admin/follow-up-requests" className={adminLinkClass}>
        Review follow-up reassignment requests
      </Link>
    </span>
  );
}
