import type { AdminDashboardData } from "@/lib/admin-query";

import {
  PANEL_CLASS,
  TILE_CLASS,
  TILE_LABEL_CLASS,
  TILE_VALUE_CLASS,
  ownershipHint,
  type DashboardOwnership,
} from "./admin-dashboard-model";
import { PanelHeading } from "./panel-heading";

function OwnershipTile({ label, ownership }: { label: string; ownership: DashboardOwnership }) {
  return (
    <div className={TILE_CLASS}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className={TILE_LABEL_CLASS}>{label}</p>
          <p className={TILE_VALUE_CLASS}>{ownership.mine} mine</p>
        </div>
        <div className="text-right">
          <p className={TILE_LABEL_CLASS}>Unassigned</p>
          <p className={TILE_VALUE_CLASS}>{ownership.unassigned}</p>
        </div>
      </div>
      <p className="mt-2 text-[11px] text-zinc-500">{ownershipHint(ownership)}</p>
    </div>
  );
}

export function AssignmentSnapshot({ data }: { data: AdminDashboardData }) {
  return (
    <article className={PANEL_CLASS}>
      <PanelHeading
        title="Assignment snapshot"
        description="What is yours now and what still needs pickup"
      />

      <div className="mt-3 grid gap-2">
        <OwnershipTile label="Review queue" ownership={data.reviewOwnership} />
        <OwnershipTile label="Q&A inbox" ownership={data.qaOwnership} />
      </div>
    </article>
  );
}
