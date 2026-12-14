import type { AdminDashboardData } from "@/lib/admin-query";

export type DashboardOwnership = AdminDashboardData["reviewOwnership"];
export type DashboardContentDebt = AdminDashboardData["contentDebt"];
export type DashboardStaffAccess = NonNullable<AdminDashboardData["staffAccessSummary"]>;
export type WatchlistTone = DashboardContentDebt["topItems"][number]["tone"];

/** The quick action's line: assigned work first, otherwise what's waiting and how old it is. */
export function pickupLine(ownership: DashboardOwnership, pressure: { hint: string }) {
  return ownership.mine > 0
    ? `${ownership.mine} assigned to you · ${ownership.unassigned} waiting for pickup`
    : `${ownership.unassigned} waiting for pickup · ${pressure.hint.toLowerCase()}`;
}

/** The assignment snapshot's hint for whichever side has work. */
export function ownershipHint(ownership: DashboardOwnership) {
  return ownership.mine > 0 ? ownership.mineHint : ownership.unassignedHint;
}

export function watchlistItemClass(tone: WatchlistTone) {
  return `rounded-sm border px-2.5 py-2 text-[11px] ${
    tone === "warning"
      ? "border-amber-200 bg-amber-50 text-amber-800"
      : "border-zinc-200 bg-white text-zinc-600"
  }`;
}

export const PANEL_CLASS = "rounded-sm border border-zinc-200 bg-white p-4";
export const PANEL_TITLE_CLASS = "ppc-heading text-sm font-semibold text-zinc-900";
export const PANEL_LINK_CLASS = "text-[11px] font-medium text-zinc-500 hover:text-zinc-900";
export const TILE_CLASS = "rounded-sm border border-zinc-100 bg-zinc-50 px-3 py-3";
export const TILE_LABEL_CLASS = "text-[10px] uppercase tracking-[0.12em] text-zinc-400";
export const TILE_VALUE_CLASS = "mt-1 text-lg font-semibold text-zinc-950";
