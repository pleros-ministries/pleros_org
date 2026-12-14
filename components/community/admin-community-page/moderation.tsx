"use client";

import type { OpenFlag } from "@/lib/db/queries/community-posts";
import type { RestrictedMember } from "@/lib/db/queries/community-restrictions";
import {
  resolveContentFlag,
  restoreCommunityMember,
  restrictCommunityMember,
} from "@/app/admin/_actions/community-actions";

import {
  countSuffix,
  flagCopy,
  flagKindLabel,
  pausedSummary,
  type RunAction,
} from "./helpers";
import { AdminSection, EmptyNote, TextButton } from "./parts";

const rowClass = "border-t border-zinc-100 pt-2 text-xs first:border-0 first:pt-0";

export function ModerationQueueSection({
  flags,
  pending,
  run,
}: {
  flags: OpenFlag[];
  pending: boolean;
  run: RunAction;
}) {
  return (
    <AdminSection title={`Moderation queue${countSuffix(flags.length)}`}>
      {flags.length === 0 ? (
        <EmptyNote>No open flags.</EmptyNote>
      ) : (
        <ul className="grid gap-2">
          {flags.map((flag) => (
            <FlagRow key={flag.id} flag={flag} pending={pending} run={run} />
          ))}
        </ul>
      )}
    </AdminSection>
  );
}

function FlagRow({
  flag,
  pending,
  run,
}: {
  flag: OpenFlag;
  pending: boolean;
  run: RunAction;
}) {
  const copy = flagCopy(flag);
  const authorId = flag.authorId;
  return (
    <li className={`grid gap-1 ${rowClass}`}>
      <div className="text-zinc-900">
        <span className="font-semibold">{flagKindLabel(flag.targetType)}</span>
        {flag.authorName ? ` by ${flag.authorName}` : ""}{" "}
        {flag.preview ? `— ${flag.preview}` : ""}
      </div>
      <div className="text-zinc-500">
        “{flag.reason}” · reported by {flag.reporterName}
        {copy.scopeNote}
      </div>
      <div className="flex flex-wrap gap-3">
        <TextButton
          disabled={pending}
          tone="text-red-700"
          onClick={() =>
            run(
              () => resolveContentFlag({ flagId: flag.id, action: "hide" }),
              copy.hideNote,
            )
          }
        >
          {copy.hideLabel}
        </TextButton>
        {authorId ? (
          <TextButton
            disabled={pending}
            onClick={() =>
              run(
                () =>
                  restrictCommunityMember({
                    userId: authorId,
                    ...(copy.messaging ? { messaging: true } : { posting: true }),
                    reason: flag.reason,
                  }),
                copy.pauseNote,
              )
            }
          >
            {copy.pauseLabel}
          </TextButton>
        ) : null}
        <TextButton
          disabled={pending}
          tone="text-zinc-500"
          onClick={() =>
            run(
              () => resolveContentFlag({ flagId: flag.id, action: "dismiss" }),
              "Flag dismissed.",
            )
          }
        >
          Dismiss
        </TextButton>
      </div>
    </li>
  );
}

export function PausedMembersSection({
  restricted,
  pending,
  run,
}: {
  restricted: RestrictedMember[];
  pending: boolean;
  run: RunAction;
}) {
  return (
    <AdminSection title={`Paused members${countSuffix(restricted.length)}`}>
      {restricted.length === 0 ? (
        <EmptyNote>
          No one is paused. Pause a member&apos;s posting or private messaging
          from a report in the moderation queue.
        </EmptyNote>
      ) : (
        <ul className="grid gap-2">
          {restricted.map((member) => (
            <li
              key={member.userId}
              className={`flex flex-wrap items-center justify-between gap-2 ${rowClass}`}
            >
              <div className="grid gap-0.5">
                <span className="font-semibold text-zinc-900">{member.name}</span>
                <span className="text-zinc-500">
                  {pausedSummary(member)}
                  {member.reason ? ` · “${member.reason}”` : ""}
                </span>
              </div>
              <TextButton
                disabled={pending}
                onClick={() =>
                  run(
                    () => restoreCommunityMember(member.userId),
                    "Member restored.",
                  )
                }
              >
                Restore
              </TextButton>
            </li>
          ))}
        </ul>
      )}
    </AdminSection>
  );
}
