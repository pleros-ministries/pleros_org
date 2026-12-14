"use client";

import { HandHelpingIcon, MessageCircleQuestionIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import type { DiscipleshipDashboardData } from "@/lib/db/queries/sogp-discipleship";

import { LeaderPromptList, PromptComposer } from "../discipleship-check-ins";
import { GroupHeader, GroupSwitcher } from "../discipleship-groups";
import { LeaderPrayerList } from "../discipleship-prayer";
import { DiscipleshipSection as SogpActivitySection } from "../discipleship-v3";
import styles from "../discipleship-v3.module.css";
import { InviteSection } from "./invite-section";
import { DiscipleParticipationTable } from "./participation-table";
import { iconClass, type LeaderEpisodeQuestion, type SelectedGroup } from "./shared";

/** The groups the viewer leads: switcher, the selected group's invitation,
 * disciples, check-ins and prayer requests. */
export function LeadingView({
  data,
  preview,
  episodeQuestions,
}: {
  data: DiscipleshipDashboardData;
  preview: boolean;
  episodeQuestions: LeaderEpisodeQuestion[];
}) {
  const { ledGroups, selectedGroup: group } = data;
  const paused = group.status === "archived";

  return (
    <>
      <GroupSwitcher
        groups={ledGroups}
        selectedId={group.id}
        createBlock={data.createGroupBlock}
        preview={preview}
      />

      {/* Keyed by group so the day, open row and toggles reset when the group changes. */}
      <Fragment key={group.id}>
        <GroupHeader
          group={group}
          discipleCount={group.disciples.length}
          openGroupCount={ledGroups.length}
          preview={preview}
        />

        {!preview && !paused ? <Link href={`/dashboard/sogp/reviews?group=${group.id}`} className="inline-flex min-h-9 items-center text-sm text-(--color-brand-blue)">Weekly group reviews</Link> : null}

        <div className={styles.column}>
          {paused ? (
            <p className="rounded-sm border border-zinc-200 bg-white p-4 text-xs text-(--color-text-muted)">
              This group has been paused by the Pleros team. Contact support if you think
              this is a mistake.
            </p>
          ) : (
            <InviteSection
              group={group}
              viewerFirstName={data.viewer.firstName}
              preview={preview}
            />
          )}

          <DisciplesSection
            group={group}
            paused={paused}
            range={data.participationRange}
            episodeQuestions={episodeQuestions}
            preview={preview}
          />
        </div>

        {!paused ? <GroupConversations group={group} preview={preview} /> : null}
      </Fragment>
    </>
  );
}

function DisciplesSection({
  group,
  paused,
  range,
  episodeQuestions,
  preview,
}: {
  group: SelectedGroup;
  paused: boolean;
  range: DiscipleshipDashboardData["participationRange"];
  episodeQuestions: LeaderEpisodeQuestion[];
  preview: boolean;
}) {
  return (
    <SogpActivitySection
      title={`Disciples (${group.disciples.length})`}
      description="See who took part each day. Tap a disciple for their progress and follow-up."
      icon={<UsersIcon className={iconClass} strokeWidth={2} />}
    >
      {group.disciples.length === 0 ? (
        <p className="text-xs text-(--color-text-muted)">
          No one yet. Share this group&apos;s invite link with the people you&apos;d
          like to walk with through SOGP.
        </p>
      ) : (
        <DiscipleParticipationTable
          groupId={group.id}
          groupName={group.name}
          paused={paused}
          prompts={group.prompts}
          episodeQuestions={episodeQuestions}
          disciples={group.disciples}
          range={range}
          preview={preview}
        />
      )}
    </SogpActivitySection>
  );
}

/** Check-ins and prayer requests for an active group. */
function GroupConversations({ group, preview }: { group: SelectedGroup; preview: boolean }) {
  return (
    <div className={styles.column}>
      <SogpActivitySection
        title="Check-ins"
        id="check-ins"
        description="Ask a question, read each answer privately and reply to encourage them."
        icon={<MessageCircleQuestionIcon className={iconClass} strokeWidth={2} />}
      >
        <PromptComposer
          groupId={group.id}
          preview={preview}
          hasDisciples={group.disciples.length > 0}
          suggestions={group.promptSuggestions.suggestions}
          levelTitle={group.promptSuggestions.levelTitle}
        />
        <LeaderPromptList
          prompts={group.prompts}
          discipleCount={group.disciples.length}
          preview={preview}
        />
      </SogpActivitySection>

      <SogpActivitySection
        title="Prayer requests"
        description="Requests this group's disciples share with you. Let them know when you've prayed."
        icon={<HandHelpingIcon className={iconClass} strokeWidth={2} />}
      >
        <LeaderPrayerList requests={group.prayerRequests} preview={preview} />
      </SogpActivitySection>
    </div>
  );
}
