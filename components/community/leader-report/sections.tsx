"use client";

import { useState, type ReactNode, type TransitionStartFunction } from "react";
import { useRouter } from "next/navigation";

import type { OpenFlag } from "@/lib/db/queries/community-posts";
import type { LeaderReport } from "@/lib/db/queries/community-reports";
import {
  nudgeAtRiskMembers,
  resolveUnitFlag,
} from "@/app/(site)/dashboard/community/_actions/leader-actions";

import { leaderReportHref, textKeys } from "./types";

const PANEL =
  "grid gap-2 rounded-sm border border-[var(--color-community-edge)] bg-white p-4";
const MUTED = "text-xs text-[var(--color-community-muted)]";

/** A pending flag must disable the nudge too, and the reverse, as one transition. */
type SharedTransition = {
  pending: boolean;
  startTransition: TransitionStartFunction;
};

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={PANEL}>
      <h2 className="text-sm font-semibold text-[var(--color-community-ink)]">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="grid gap-0.5 rounded-sm border border-[var(--color-community-edge)] bg-white p-3">
      <span className="text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-[var(--color-community-muted)]">
        {label}
      </span>
      <span className="text-base font-semibold text-[var(--color-community-ink)]">
        {value}
      </span>
    </div>
  );
}

/** The group's name, with a switcher when the viewer manages several groups. */
export function ReportHeader({
  report,
  unitOptions,
}: {
  report: LeaderReport;
  unitOptions: Array<{ id: number; name: string }>;
}) {
  const router = useRouter();
  return (
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-lg font-semibold text-[var(--color-community-ink)]">
        {report.unitName}
      </h1>
      {unitOptions.length > 1 ? (
        <select
          aria-label="Group"
          defaultValue={String(report.unitId)}
          onChange={(event) => router.push(leaderReportHref(event.target.value))}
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
  );
}

export function ReportStats({ report }: { report: LeaderReport }) {
  const { some, done } = report.preparationBuckets;
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Stat label="Members" value={report.memberCount} />
      <Stat label="Prep started" value={`${some + done}/${report.memberCount}`} />
      <Stat label="Prep complete" value={done} />
      <Stat label="Prayer active" value={report.morningPrayerActive} />
    </div>
  );
}

function FlagItem({
  flag,
  pending,
  onResolve,
}: {
  flag: OpenFlag;
  pending: boolean;
  onResolve: (flagId: number, action: "hide" | "dismiss") => void;
}) {
  return (
    <li className="grid gap-1 py-2.5 text-xs">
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
          onClick={() => onResolve(flag.id, "hide")}
          className="font-medium text-red-700 underline underline-offset-2 disabled:opacity-50"
        >
          Hide content
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => onResolve(flag.id, "dismiss")}
          className="text-[var(--color-community-muted)] underline underline-offset-2 disabled:opacity-50"
        >
          Dismiss
        </button>
      </div>
    </li>
  );
}

/** Open reports on the group's posts and comments, to hide or dismiss. */
export function FlagsSection({
  flags,
  pending,
  startTransition,
}: { flags: OpenFlag[] } & SharedTransition) {
  const router = useRouter();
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

  return (
    <Panel title={`Reported in your group (${flags.length})`}>
      {flags.length === 0 ? (
        <p className={MUTED}>
          Nothing has been reported. Reports from members appear here.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--color-community-edge)]">
          {flags.map((flag) => (
            <FlagItem
              key={flag.id}
              flag={flag}
              pending={pending}
              onResolve={resolveFlag}
            />
          ))}
        </ul>
      )}
      {flagNote ? (
        <p role="status" className="text-xs text-[var(--color-community-ink)]">
          {flagNote}
        </p>
      ) : null}
    </Panel>
  );
}

/** Members who haven't started preparation or Prayer Watch, by first name, with a nudge. */
export function AtRiskSection({
  report,
  pending,
  startTransition,
}: { report: LeaderReport } & SharedTransition) {
  const [message, setMessage] = useState(
    "Checking in — is everything okay? We'd love to see you in the community.",
  );
  const [note, setNote] = useState<string | null>(null);

  function nudge() {
    startTransition(async () => {
      setNote(null);
      try {
        await nudgeAtRiskMembers({ unitId: report.unitId, message });
        setNote("Nudge sent.");
      } catch (e) {
        setNote(e instanceof Error ? e.message : "Could not send.");
      }
    });
  }

  return (
    <Panel title={`At risk (${report.atRisk.length})`}>
      {report.atRisk.length === 0 ? (
        <p className={MUTED}>
          Everyone has started preparation or Prayer Watch.
        </p>
      ) : (
        <>
          <p className={MUTED}>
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
            onClick={nudge}
            className="inline-flex h-8 w-fit items-center rounded-sm bg-[var(--color-community-blue)] px-3 text-xs font-semibold text-white disabled:opacity-50"
          >
            {pending ? "Sending…" : "Nudge at-risk members"}
          </button>
          {note ? <p className="text-xs text-[var(--color-community-ink)]">{note}</p> : null}
        </>
      )}
    </Panel>
  );
}

export function RecentJoinersSection({
  joiners,
}: {
  joiners: LeaderReport["recentJoiners"];
}) {
  const keys = textKeys(joiners, (j) => `${j.firstName}|${j.joinedMonth}`);
  return (
    <Panel title="Recent joiners">
      {joiners.length === 0 ? (
        <p className={MUTED}>No members yet.</p>
      ) : (
        <ul className="text-xs text-[var(--color-community-ink)]">
          {joiners.map((joiner, position) => (
            <li key={keys[position]}>
              {joiner.firstName} · joined {joiner.joinedMonth}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
