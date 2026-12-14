"use client";

import { Fragment, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ExpandButton } from "@/components/ppc/expandable-table-row";
import { totalReached, type MinistryNumbers } from "@/lib/community/ministry-report";
import { dateKeyLabel } from "@/lib/community/time";
import { shiftDate } from "@/lib/sogp/daily-date";

import type { OpenFlag } from "@/lib/db/queries/community-posts";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";
import type { StaffOutreachContact } from "@/lib/db/queries/outreach-contacts";
import type { LeaderReport } from "@/lib/db/queries/community-reports";
import {
  nudgeAtRiskMembers,
  resolveUnitFlag,
} from "@/app/(site)/dashboard/community/_actions/leader-actions";

import type { ContactViewer } from "./report/contact-detail";
import { MemberActivityList } from "./report/member-activity-list";
import { OutreachContactBrowser } from "./report/outreach-contact-browser";

/** One day of the group's ministry activities, for its assigned pastor and admins. */
export type LeaderMinistryDay = {
  today: string;
  dateKey: string;
  memberCount: number;
  /** Members who logged at least one activity that day. */
  rows: Array<{
    userId: string;
    name: string;
    activities: MemberActivity[];
    totals: MinistryNumbers;
  }>;
};

export function LeaderReportView({
  report,
  flags,
  ministry,
  outreach,
  unitOptions,
  today,
  viewer,
}: {
  report: LeaderReport;
  /** Open reports on this group's posts and comments. */
  flags: OpenFlag[];
  /** null for a member leader, who does not see ministry reports. */
  ministry: LeaderMinistryDay | null;
  /** People the group's members met in the last 90 days; null for a member leader. */
  outreach: StaffOutreachContact[] | null;
  /** Every unit the viewer manages; a switcher appears when there are several. */
  unitOptions: Array<{ id: number; name: string }>;
  today: string;
  viewer: ContactViewer;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  const [message, setMessage] = useState(
    "Checking in — is everything okay? We'd love to see you in the community.",
  );
  const [note, setNote] = useState<string | null>(null);
  const [flagNote, setFlagNote] = useState<string | null>(null);

  function resolveFlag(flagId: number, action: "hide" | "dismiss") {
    startTransition(async () => {
      setFlagNote(null);
      try {
        await resolveUnitFlag({ flagId, action });
        setFlagNote(action === "hide" ? "Content hidden." : "Report dismissed.");
        router.refresh();
      } catch {
        setFlagNote("Could not update that report. Try again.");
      }
    });
  }

  const stat = (label: string, value: string | number) => (
    <div className="grid gap-0.5 rounded-sm border border-[var(--color-community-edge)] bg-white p-3">
      <span className="text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-[var(--color-community-muted)]">
        {label}
      </span>
      <span className="text-base font-semibold text-[var(--color-community-ink)]">
        {value}
      </span>
    </div>
  );

  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold text-[var(--color-community-ink)]">
          {report.unitName}
        </h1>
        {unitOptions.length > 1 ? (
          <select
            aria-label="Group"
            defaultValue={String(report.unitId)}
            onChange={(event) =>
              router.push(
                `/dashboard/community/leader?unitId=${event.target.value}`,
              )
            }
            className="h-8 rounded-sm border border-[var(--color-community-edge)] px-2 text-xs"
          >
            {unitOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        ) : null}
      </header>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stat("Members", report.memberCount)}
        {stat(
          "Prep started",
          `${report.preparationBuckets.some + report.preparationBuckets.done}/${report.memberCount}`,
        )}
        {stat("Prep complete", report.preparationBuckets.done)}
        {stat("Prayer active", report.morningPrayerActive)}
      </div>

      {ministry ? (
        <section className="grid gap-2 rounded-sm border border-[var(--color-community-edge)] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--color-community-ink)]">
              Ministry reports · {dateKeyLabel(ministry.dateKey)}
            </h2>
            <div className="flex items-center gap-3 text-xs">
              <Link
                href={`/dashboard/community/leader?unitId=${report.unitId}&date=${shiftDate(ministry.dateKey, -1)}`}
                scroll={false}
                className="text-[var(--color-community-blue)] underline underline-offset-2"
              >
                Previous day
              </Link>
              {ministry.dateKey < ministry.today ? (
                <Link
                  href={`/dashboard/community/leader?unitId=${report.unitId}&date=${shiftDate(ministry.dateKey, 1)}`}
                  scroll={false}
                  className="text-[var(--color-community-blue)] underline underline-offset-2"
                >
                  Next day
                </Link>
              ) : null}
            </div>
          </div>
          <p className="text-xs text-[var(--color-community-muted)]">
            {ministry.rows.length} of {ministry.memberCount} members sent a
            report. Numbers are as each person entered them; open a row for
            each activity and its note.
          </p>
          {ministry.rows.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--color-community-canvas)] text-[var(--color-community-muted)]">
                  <tr>
                    <th className="px-2 py-2 font-medium">Member</th>
                    <th className="px-2 py-2 text-right font-medium">Activities</th>
                    <th className="px-2 py-2 text-right font-medium">Reached</th>
                    <th className="px-2 py-2 text-right font-medium">Present</th>
                    <th className="px-2 py-2 text-right font-medium">Saved</th>
                    <th className="px-2 py-2 text-right font-medium">Follow-ups</th>
                    <th className="px-2 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-community-edge)]">
                  {ministry.rows.map((row) => {
                    const open = expandedMember === row.userId;
                    const detailId = `leader-ministry-${row.userId}`;
                    return (
                      <Fragment key={row.userId}>
                        <tr>
                          <td className="whitespace-nowrap px-2 py-2 font-medium text-[var(--color-community-ink)]">
                            {row.name}
                          </td>
                          <td className="px-2 py-2 text-right tabular-nums text-[var(--color-community-ink)]">
                            {row.activities.length}
                          </td>
                          <td className="px-2 py-2 text-right tabular-nums text-[var(--color-community-ink)]">
                            {totalReached(row.totals)}
                          </td>
                          <td className="px-2 py-2 text-right tabular-nums text-[var(--color-community-ink)]">
                            {row.totals.attendance}
                          </td>
                          <td className="px-2 py-2 text-right tabular-nums text-[var(--color-community-ink)]">
                            {row.totals.saved}
                          </td>
                          <td className="px-2 py-2 text-right tabular-nums text-[var(--color-community-ink)]">
                            {row.totals.followUps}
                          </td>
                          <td className="px-2 py-1 text-right">
                            <ExpandButton
                              expanded={open}
                              controls={detailId}
                              label={`activities for ${row.name}`}
                              onToggle={() =>
                                setExpandedMember(open ? null : row.userId)
                              }
                            />
                          </td>
                        </tr>
                        {open ? (
                          <tr id={detailId} className="bg-[var(--color-community-canvas)]/60">
                            <td colSpan={7} className="px-3 py-2.5">
                              <MemberActivityList activities={row.activities} />
                            </td>
                          </tr>
                        ) : null}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}

      {outreach ? (
        <section className="overflow-hidden rounded-sm border border-[var(--color-community-edge)] bg-white">
          <div className="grid gap-0.5 border-b border-[var(--color-community-edge)] px-4 py-3">
            <h2 className="text-sm font-semibold text-[var(--color-community-ink)]">
              People met in ministry
            </h2>
            <p className="text-xs text-[var(--color-community-muted)]">
              Recorded by this group&apos;s members in the last 90 days. Open a
              person for their history, log a follow-up or update their status.
            </p>
          </div>
          <OutreachContactBrowser
            contacts={outreach}
            today={today}
            viewer={viewer}
            staff
            defaultStatus="pending"
            emptyText="No one has been recorded yet."
          />
        </section>
      ) : null}

      <section className="grid gap-2 rounded-sm border border-[var(--color-community-edge)] bg-white p-4">
        <h2 className="text-sm font-semibold text-[var(--color-community-ink)]">
          Reported in your group ({flags.length})
        </h2>
        {flags.length === 0 ? (
          <p className="text-xs text-[var(--color-community-muted)]">
            Nothing has been reported. Reports from members appear here.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-community-edge)]">
            {flags.map((flag) => (
              <li key={flag.id} className="grid gap-1 py-2.5 text-xs">
                <p className="text-[var(--color-community-muted)]">
                  {flag.targetType === "post" ? "Post" : "Comment"}
                  {flag.authorName ? ` by ${flag.authorName}` : ""} · reported
                  by {flag.reporterName}
                </p>
                {flag.preview ? (
                  <p className="text-sm text-[var(--color-community-ink)]">“{flag.preview}”</p>
                ) : null}
                <p className="text-[var(--color-community-ink)]">Reason: {flag.reason}</p>
                <div className="flex items-center gap-4 pt-0.5">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => resolveFlag(flag.id, "hide")}
                    className="font-medium text-red-700 underline underline-offset-2 disabled:opacity-50"
                  >
                    Hide content
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => resolveFlag(flag.id, "dismiss")}
                    className="text-[var(--color-community-muted)] underline underline-offset-2 disabled:opacity-50"
                  >
                    Dismiss
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {flagNote ? (
          <p role="status" className="text-xs text-[var(--color-community-ink)]">
            {flagNote}
          </p>
        ) : null}
      </section>

      <section className="grid gap-2 rounded-sm border border-[var(--color-community-edge)] bg-white p-4">
        <h2 className="text-sm font-semibold text-[var(--color-community-ink)]">
          At risk ({report.atRisk.length})
        </h2>
        {report.atRisk.length === 0 ? (
          <p className="text-xs text-[var(--color-community-muted)]">
            Everyone has started preparation or Prayer Watch.
          </p>
        ) : (
          <>
            <p className="text-xs text-[var(--color-community-muted)]">
              {report.atRisk.map((m) => m.firstName).join(", ")}
            </p>
            <textarea
              aria-label="Message to the members at risk"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={2}
              className="rounded-sm border border-[var(--color-community-edge)] p-2 text-xs"
            />
            <button
              type="button"
              disabled={pending || !message.trim()}
              onClick={() =>
                startTransition(async () => {
                  setNote(null);
                  try {
                    await nudgeAtRiskMembers({
                      unitId: report.unitId,
                      message,
                    });
                    setNote("Nudge sent.");
                  } catch (e) {
                    setNote(e instanceof Error ? e.message : "Could not send.");
                  }
                })
              }
              className="inline-flex h-8 w-fit items-center rounded-sm bg-[var(--color-community-blue)] px-3 text-xs font-semibold text-white disabled:opacity-50"
            >
              {pending ? "Sending…" : "Nudge at-risk members"}
            </button>
            {note ? <p className="text-xs text-[var(--color-community-ink)]">{note}</p> : null}
          </>
        )}
      </section>

      <section className="grid gap-2 rounded-sm border border-[var(--color-community-edge)] bg-white p-4">
        <h2 className="text-sm font-semibold text-[var(--color-community-ink)]">
          Recent joiners
        </h2>
        {report.recentJoiners.length === 0 ? (
          <p className="text-xs text-[var(--color-community-muted)]">No members yet.</p>
        ) : (
          <ul className="text-xs text-[var(--color-community-ink)]">
            {report.recentJoiners.map((joiner, index) => (
              <li key={index}>
                {joiner.firstName} · joined {joiner.joinedMonth}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
