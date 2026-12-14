import type { ReactNode } from "react";

import { TILE_CLASS, TILE_LABEL_CLASS, TILE_VALUE_CLASS } from "./admin-dashboard-model";

type SnapshotTileProps = {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
};

/** A labelled count, with an optional line under it. */
export function SnapshotTile({ label, value, hint }: SnapshotTileProps) {
  return (
    <div className={TILE_CLASS}>
      <p className={TILE_LABEL_CLASS}>{label}</p>
      <p className={TILE_VALUE_CLASS}>{value}</p>
      {hint === undefined ? null : <p className="mt-1 text-[11px] text-zinc-500">{hint}</p>}
    </div>
  );
}
