import Link from "next/link";

import type { AdminDashboardData } from "@/lib/admin-query";

import {
  PANEL_CLASS,
  PANEL_LINK_CLASS,
  TILE_CLASS,
  TILE_LABEL_CLASS,
  watchlistItemClass,
  type DashboardContentDebt,
  type DashboardStaffAccess,
} from "./admin-dashboard-model";
import { PanelHeading } from "./panel-heading";
import { SnapshotTile } from "./snapshot-tile";

function StaffTiles({ staff }: { staff: DashboardStaffAccess }) {
  return (
    <>
      <SnapshotTile
        label="Staff accounts"
        value={staff.totalStaff}
        hint={`${staff.admins} admins · ${staff.instructors} instructors`}
      />
      <SnapshotTile
        label="Staff invites"
        value={staff.pendingInvites}
        hint={`${staff.expiredInvites} expired · ${staff.acceptedInvites} accepted`}
      />
    </>
  );
}

function ContentWatchlist({ items }: { items: DashboardContentDebt["topItems"] }) {
  return (
    <div className={`${TILE_CLASS} sm:col-span-2`}>
      <p className={TILE_LABEL_CLASS}>Content watchlist</p>
      {items.length ? (
        <div className="mt-2 grid gap-1.5">
          {items.map((item) => (
            <div key={item.id} className={watchlistItemClass(item.tone)}>
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">{item.title}</span>
                <span>{item.detail}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-[11px] text-zinc-500">
          No draft lessons waiting on admin action.
        </p>
      )}
    </div>
  );
}

export function PlatformSnapshot({ data }: { data: AdminDashboardData }) {
  const debt = data.contentDebt;
  return (
    <article className={PANEL_CLASS}>
      <PanelHeading
        title="Platform snapshot"
        description="Current platform totals and publishing state"
        action={
          data.canManageContent ? (
            <Link href="/admin/platform" className={PANEL_LINK_CLASS}>
              Open controls
            </Link>
          ) : null
        }
      />

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <SnapshotTile label="Users" value={data.counts.users} />
        <SnapshotTile label="Published lessons" value={data.counts.publishedLessons} />
        <SnapshotTile
          label="Incomplete drafts"
          value={debt.incompleteDraftLessons}
          hint={`${debt.readyDraftLessons} ready to publish`}
        />
        <SnapshotTile
          label="Published gaps"
          value={debt.publishedWithGaps}
          hint={`${debt.totalDebt} total content debt`}
        />
        {data.staffAccessSummary ? <StaffTiles staff={data.staffAccessSummary} /> : null}
        <ContentWatchlist items={debt.topItems} />
      </div>
    </article>
  );
}
