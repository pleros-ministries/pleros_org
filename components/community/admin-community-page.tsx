"use client";

import type { UnitWithCounts } from "@/lib/db/queries/community-units";
import type { AdminPost, OpenFlag } from "@/lib/db/queries/community-posts";
import type { RestrictedMember } from "@/lib/db/queries/community-restrictions";
import { backfillCommunityUnits } from "@/app/admin/_actions/community-actions";

import { LocationGroupsTable } from "./admin-community-page/location-groups";
import {
  ModerationQueueSection,
  PausedMembersSection,
} from "./admin-community-page/moderation";
import { OfficialPostsSection } from "./admin-community-page/official-posts";
import { useAdminRun } from "./admin-community-page/use-admin-run";

/**
 * Community admin: official posts (optionally to the SOGP Telegram channel),
 * the moderation queue, paused members and the location groups, each archived
 * or restored one at a time.
 */
export function AdminCommunityPage({
  units,
  posts,
  flags,
  restricted,
  enrolmentCount,
  memberCount,
}: {
  units: UnitWithCounts[];
  posts: AdminPost[];
  flags: OpenFlag[];
  restricted: RestrictedMember[];
  enrolmentCount: number;
  memberCount: number;
}) {
  const { pending, message, run } = useAdminRun();
  const unplaced = enrolmentCount - memberCount;

  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="ppc-heading text-lg font-semibold text-zinc-900">
          Community
        </h1>
        <p className="text-xs text-zinc-500">
          {enrolmentCount} enrolments · {memberCount} placed in a unit
          {unplaced > 0 ? ` · ${unplaced} not yet placed` : ""}.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => backfillCommunityUnits())}
          className="inline-flex h-9 items-center rounded-sm bg-[var(--color-brand-blue)] px-3 text-xs font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Working…" : "Run unit backfill"}
        </button>
        {message ? (
          <span className="text-xs text-zinc-600" role="status">
            {message}
          </span>
        ) : null}
      </div>

      <OfficialPostsSection posts={posts} pending={pending} run={run} />
      <ModerationQueueSection flags={flags} pending={pending} run={run} />
      <PausedMembersSection restricted={restricted} pending={pending} run={run} />
      <LocationGroupsTable units={units} pending={pending} run={run} />
    </div>
  );
}
