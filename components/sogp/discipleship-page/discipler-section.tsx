"use client";

import { HeartHandshakeIcon, MessageCircleIcon } from "lucide-react";
import {
  leaveDiscipleshipGroupAction,
  setDiscipleSharesPhoneAction,
} from "@/app/(site)/dashboard/sogp/discipleship/_actions";

import { DisciplePromptList, formatDiscipleshipDate, useDiscipleshipAction } from "../discipleship-check-ins";
import { OwnEpisodeQuestionList } from "../discipleship-episode-questions";
import { DisciplePrayerSection } from "../discipleship-prayer";
import { DiscipleshipSection as SogpActivitySection } from "../discipleship-v3";
import { ActionError, ConfirmActionButton, SharePhoneToggle } from "./action-controls";
import {
  countWaiting,
  dangerButtonClass,
  iconClass,
  whatsappButtonClass,
  type MyDiscipler,
  type OwnEpisodeQuestion,
} from "./shared";

export function DisciplerSection({
  discipler,
  preview,
  ownEpisodeQuestions,
}: {
  discipler: MyDiscipler;
  preview: boolean;
  ownEpisodeQuestions: OwnEpisodeQuestion[];
}) {
  const leave = useDiscipleshipAction(preview);
  const waiting = countWaiting(discipler);

  return (
    <SogpActivitySection
      title={`Your discipler: ${discipler.leaderFirstName}`}
      description={
        waiting > 0
          ? `${waiting} check-in${waiting === 1 ? "" : "s"} waiting for your answer.`
          : `You joined ${discipler.groupName} on ${formatDiscipleshipDate(discipler.joinedAt)}.`
      }
      icon={<HeartHandshakeIcon className={iconClass} strokeWidth={2} />}
    >
      {discipler.whatsappUrl ? (
        <a
          href={discipler.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${whatsappButtonClass} justify-self-start`}
        >
          <MessageCircleIcon className="size-3.5" strokeWidth={2} /> Message {discipler.leaderFirstName} on
          WhatsApp
        </a>
      ) : null}
      <DisciplePromptList
        prompts={discipler.prompts}
        leaderFirstName={discipler.leaderFirstName}
        preview={preview}
      />
      <OwnEpisodeQuestionList questions={ownEpisodeQuestions} leaderFirstName={discipler.leaderFirstName} preview={preview} />
      <DisciplePrayerSection
        requests={discipler.prayerRequests}
        leaderFirstName={discipler.leaderFirstName}
        preview={preview}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3">
        <SharePhoneToggle
          id="disciple-shares-phone"
          label={`Let ${discipler.leaderFirstName} contact me on WhatsApp`}
          initial={discipler.sharesPhone}
          preview={preview}
          onChange={(sharesPhone) => setDiscipleSharesPhoneAction({ groupId: discipler.groupId, sharesPhone })}
        />
        <ConfirmActionButton
          action={leave}
          question={`Leave ${discipler.groupName}? ${discipler.leaderFirstName} won’t look after you in it any more. Your other groups don’t change.`}
          run={() => leaveDiscipleshipGroupAction({ groupId: discipler.groupId })}
          className={dangerButtonClass}
        >
          Leave group
        </ConfirmActionButton>
      </div>
      <ActionError error={leave.error} />
    </SogpActivitySection>
  );
}
