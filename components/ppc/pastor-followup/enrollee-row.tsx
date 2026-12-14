"use client";

import { useState, useTransition } from "react";
import Link from "next/link";

import { recordFollowUpContact } from "@/app/admin/(app)/(pastor-only)/_actions/pastor-followup-actions";
import { CohortMoveControls, CohortMoveTag } from "@/components/ppc/cohort-move-controls";
import { FollowUpMessageDialog } from "@/components/ppc/follow-up-message-dialog";
import type { PastorEnrollee } from "@/lib/db/queries/pastor-followups";
import type { CohortMoveState, CohortMoveTarget } from "@/lib/sogp/cohort-move";
import type { FullnessMembership } from "@/lib/sogp/fullness";
import { STUDENT_STATUS_META } from "@/lib/sogp/student-status";

import { FullnessSelect, FullnessTag } from "./fullness-controls";
import { relativeTime } from "./pastor-followup-model";

/** Logs a call against the enrollee's pastor; `pending` while it saves. */
function useLogCall(enrollee: PastorEnrollee, isAdmin: boolean) {
  const [pending, startTransition] = useTransition();

  function logCall() {
    // Contacts are logged against the enrollee's pastor; unassigned enrollees
    // can still be called, there's just no queue to record it in.
    if (isAdmin && !enrollee.pastorUserId) return;
    startTransition(async () => {
      const result = await recordFollowUpContact({
        enrollmentId: enrollee.enrollmentId,
        channel: "call",
        pastorUserId: enrollee.pastorUserId ?? undefined,
      });
      if (result.error) {
        console.error("Could not log contact:", result.error);
      }
    });
  }

  return { pending, logCall };
}

function contactSummary(enrollee: PastorEnrollee): string {
  return enrollee.contactCount > 0 && enrollee.lastContactedAt
    ? `Contacted ${enrollee.contactCount}x, last ${relativeTime(enrollee.lastContactedAt)}`
    : "Not yet contacted";
}

function EnrolleeDetails({
  enrollee,
  showPastor,
}: {
  enrollee: PastorEnrollee;
  showPastor: boolean;
}) {
  return (
    <>
      <p className="text-zinc-500">
        {enrollee.email} · {enrollee.phone}
      </p>
      <p className="text-zinc-500">
        {enrollee.region ? `${enrollee.region}, ` : ""}
        {enrollee.country}
        {enrollee.birthYear ? ` · Born ${enrollee.birthYear}` : ""}
      </p>
      <p className="text-zinc-500">
        {enrollee.cohortTitle} · {enrollee.status.replaceAll("_", " ")}
        {enrollee.referralSource
          ? ` · Heard via ${enrollee.referralSource.replaceAll("_", " ")}`
          : ""}
        {showPastor ? ` · Pastor: ${enrollee.pastorName ?? "Unassigned"}` : ""}
      </p>
      <p className="text-zinc-500">
        Prep: {enrollee.preparationDaysComplete}/{enrollee.preparationDaysTotal} ·
        Morning prayer: {enrollee.morningPrayerDays}d · Reviews:{" "}
        {enrollee.reviewSessionsComplete}
      </p>
      <p className="text-zinc-500">
        Quizzes: {enrollee.quizzesPassed}/{enrollee.quizzesTotal} · Responses
        approved: {enrollee.responsesApproved} · Certificate:{" "}
        {enrollee.certificateIssued ? "Issued" : "Not yet"} · Referred:{" "}
        {enrollee.referredCount}
      </p>
      <p className="text-zinc-500">
        WhatsApp: {enrollee.whatsappConsent ? "Opted in" : "Not opted in"} ·{" "}
        {contactSummary(enrollee)}
      </p>
    </>
  );
}

function EnrolleeHeading({
  enrollee,
  isAdmin,
  selected,
  onSelectedChange,
  moveState,
}: {
  enrollee: PastorEnrollee;
  isAdmin: boolean;
  selected: boolean;
  onSelectedChange: (selected: boolean) => void;
  moveState: CohortMoveState | undefined;
}) {
  const statusMeta = STUDENT_STATUS_META[enrollee.followUpStatus];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {isAdmin ? (
        <input
          type="checkbox"
          checked={selected}
          onChange={(event) => onSelectedChange(event.target.checked)}
          aria-label={`Select ${enrollee.name}`}
          className="size-4 accent-[var(--color-brand-blue)]"
        />
      ) : null}
      <Link
        href={`/admin/my-enrollees/${enrollee.enrollmentId}`}
        className="ppc-heading w-fit text-sm font-semibold text-zinc-900 hover:underline"
      >
        {enrollee.name}
      </Link>
      <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[0.65rem] font-semibold text-zinc-700">
        {statusMeta.emoji} {statusMeta.label}
      </span>
      <FullnessTag value={enrollee.fullness} />
      <CohortMoveTag state={moveState} />
    </div>
  );
}

export function EnrolleeRow({
  enrollee,
  isAdmin,
  showPastor,
  selected,
  onSelectedChange,
  onSetFullness,
  fullnessPending,
  moveTarget,
  moveState,
}: {
  enrollee: PastorEnrollee;
  isAdmin: boolean;
  showPastor: boolean;
  selected: boolean;
  onSelectedChange: (selected: boolean) => void;
  onSetFullness: (value: FullnessMembership | null) => void;
  fullnessPending: boolean;
  /** The cohort this enrollee can move to, or null when the move isn't open to them. */
  moveTarget: CohortMoveTarget | null;
  moveState: CohortMoveState | undefined;
}) {
  const { pending, logCall } = useLogCall(enrollee, isAdmin);
  const [followUpOpen, setFollowUpOpen] = useState(false);

  const contactButton = `inline-flex h-8 items-center gap-1.5 rounded-sm border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 ${pending ? "opacity-60" : ""}`;

  return (
    <div
      className={`grid gap-3 border-b border-zinc-100 p-4 last:border-b-0 sm:grid-cols-[1fr_auto] sm:items-start ${
        selected ? "bg-sky-50/50" : ""
      }`}
    >
      <div className="grid gap-1 text-xs">
        <EnrolleeHeading
          enrollee={enrollee}
          isAdmin={isAdmin}
          selected={selected}
          onSelectedChange={onSelectedChange}
          moveState={moveState}
        />
        <EnrolleeDetails enrollee={enrollee} showPastor={showPastor} />
      </div>

      <div className="flex flex-wrap items-start gap-2">
        {isAdmin ? (
          <FullnessSelect
            value={enrollee.fullness}
            disabled={fullnessPending}
            onChange={onSetFullness}
            label={`Fullness tag for ${enrollee.name}`}
          />
        ) : null}
        <Link
          href={`/admin/my-enrollees/${enrollee.enrollmentId}`}
          className={contactButton}
        >
          Review assignments
        </Link>
        <button
          type="button"
          onClick={() => setFollowUpOpen(true)}
          className={contactButton}
        >
          Follow up
        </button>
        <a href={`tel:${enrollee.phone}`} onClick={logCall} className={contactButton}>
          Call
        </a>
        {moveTarget ? (
          <CohortMoveControls enrollee={enrollee} target={moveTarget} state={moveState} />
        ) : null}
      </div>

      <FollowUpMessageDialog
        open={followUpOpen}
        onOpenChange={setFollowUpOpen}
        enrollee={enrollee}
        pastorUserId={enrollee.pastorUserId}
      />
    </div>
  );
}
