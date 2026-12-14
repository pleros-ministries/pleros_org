"use client";

import { MessageCircleIcon } from "lucide-react";
import {
  logWhatsAppContactAction,
  removeDiscipleAction,
} from "@/app/(site)/dashboard/sogp/discipleship/_actions";
import { ProgressBar } from "@/components/ppc/progress-bar";
import type { DiscipleSummary } from "@/lib/db/queries/sogp-discipleship";

import { LeaderPromptList, formatDiscipleshipDate, useDiscipleshipAction } from "../discipleship-check-ins";
import { LeaderEpisodeQuestionList } from "../discipleship-episode-questions";
import { DiscipleFollowUp, LastContactLine } from "../discipleship-nudge";
import { DiscipleProfile } from "../discipleship-v3";
import { ActionError, ConfirmActionButton } from "./action-controls";
import {
  dangerButtonClass,
  whatsappButtonClass,
  type GroupPrompts,
  type LeaderEpisodeQuestion,
} from "./shared";

/** A disciple's overall progress, follow-up and actions — the dropdown under
 * their row in the participation table. */
export function DiscipleDetails({
  disciple,
  groupName,
  paused,
  prompts,
  episodeQuestions,
  preview,
}: {
  disciple: DiscipleSummary;
  groupName: string;
  paused: boolean;
  prompts: GroupPrompts;
  episodeQuestions: LeaderEpisodeQuestion[];
  preview: boolean;
}) {
  const remove = useDiscipleshipAction(preview);

  return (
    <DiscipleProfile
      name={disciple.name}
      groupName={groupName}
      paused={paused}
      actions={<WhatsAppAction disciple={disciple} preview={preview} />}
      checkIns={paused ? undefined : <DiscipleCheckIns disciple={disciple} prompts={prompts} preview={preview} />}
      questions={
        paused || !episodeQuestions.length ? undefined : (
          <LeaderEpisodeQuestionList questions={episodeQuestions} preview={preview} />
        )
      }
      reviews={<DiscipleReviews disciple={disciple} />}
    >
      <p className="text-[0.7rem] text-zinc-400">
        Joined {formatDiscipleshipDate(disciple.joinedAt)}
        {disciple.lastActiveAt
          ? ` · Last active ${formatDiscipleshipDate(disciple.lastActiveAt)}`
          : " · No activity yet"}
      </p>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
        <Metric
          label="Pre-SOGP"
          value={disciple.preparationDaysComplete}
          max={disciple.preparationDaysTotal}
        />
        <Metric label="Assessments" value={disciple.coreCompleted} max={disciple.coreTotal} />
        <Metric
          label="Morning Prayer Watch"
          value={disciple.prayerCompleted}
          max={disciple.prayerTotal}
          suffix={disciple.prayerPercent !== null ? `${disciple.prayerPercent}%` : undefined}
        />
        <Metric label="Daily reviews" value={disciple.reviewsCompleted} max={disciple.reviewsTotal} />
      </dl>

      <DiscipleScores disciple={disciple} />

      <div className="grid gap-2 border-t border-zinc-100 pt-2.5">
        <LastContactLine disciple={disciple} />
        <DiscipleFollowUp disciple={disciple} preview={preview} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-2.5">
        <ConfirmActionButton
          action={remove}
          question={`Remove ${disciple.firstName} from your group?`}
          run={() => removeDiscipleAction({ membershipId: disciple.membershipId })}
          className={dangerButtonClass}
        >
          Remove
        </ConfirmActionButton>
      </div>
      <ActionError error={remove.error} />
    </DiscipleProfile>
  );
}

function WhatsAppAction({ disciple, preview }: { disciple: DiscipleSummary; preview: boolean }) {
  if (!disciple.whatsappUrl) {
    return <span className="text-[13px] text-(--color-text-muted)">WhatsApp not shared</span>;
  }
  return (
    <a
      href={disciple.whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={whatsappButtonClass}
      onClick={() => {
        if (!preview) void logWhatsAppContactAction({ membershipId: disciple.membershipId });
      }}
    >
      <MessageCircleIcon className="size-5" strokeWidth={2.1} />
      Message {disciple.firstName} on WhatsApp
    </a>
  );
}

/** The group's check-ins with only this disciple's answers. */
function DiscipleCheckIns({
  disciple,
  prompts,
  preview,
}: {
  disciple: DiscipleSummary;
  prompts: GroupPrompts;
  preview: boolean;
}) {
  const own = prompts.map((prompt) => ({
    ...prompt,
    responses: prompt.responses.filter((response) => response.discipleEnrollmentId === disciple.enrollmentId),
  }));
  return (
    <>
      <p className="text-[13px] text-(--color-text-muted)">
        These group check-in responses are private to you and {disciple.firstName}.
      </p>
      <LeaderPromptList prompts={own} discipleCount={1} preview={preview} />
    </>
  );
}

function DiscipleReviews({ disciple }: { disciple: DiscipleSummary }) {
  return (
    <>
      <Metric label="Recorded daily reviews" value={disciple.reviewsCompleted} max={disciple.reviewsTotal} />
      <p className="text-[13px] text-(--color-text-muted)">
        Use the daily participation view to see recorded attendance by date. Weekly group review scheduling is not
        connected here yet.
      </p>
    </>
  );
}

function DiscipleScores({ disciple }: { disciple: DiscipleSummary }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.7rem] text-(--color-text-muted)">
      <span>
        Average score:{" "}
        <span className="font-semibold text-zinc-800">
          {disciple.averageQuizScore !== null ? `${disciple.averageQuizScore}%` : "No quizzes yet"}
        </span>
      </span>
      <span>
        Certificate eligibility (existing rules):{" "}
        <span className={`font-semibold ${disciple.eligible ? "text-emerald-700" : "text-zinc-800"}`}>
          {disciple.eligible ? "On course to qualify" : "Not yet eligible"}
        </span>
      </span>
    </div>
  );
}

function Metric({
  label,
  value,
  max,
  suffix,
}: {
  label: string;
  value: number | null;
  max: number | null;
  suffix?: string;
}) {
  const ready = value !== null && max !== null && max > 0;
  return (
    <div className="grid gap-1">
      <dt className="text-[13px] font-medium text-(--color-text-muted)">{label}</dt>
      <dd className="grid gap-1">
        <span className="text-xs text-zinc-700">
          {ready ? `${value} of ${max}` : "Not started"}
          {ready && suffix ? <span className="text-zinc-400"> · {suffix}</span> : null}
        </span>
        {ready ? <ProgressBar value={value} max={max} /> : null}
      </dd>
    </div>
  );
}
