"use client";

import { LinkIcon } from "lucide-react";
import {
  regenerateInviteLinkAction,
  setLeaderSharesPhoneAction,
} from "@/app/(site)/dashboard/sogp/discipleship/_actions";
import { buildDiscipleshipShareMessage } from "@/lib/sogp/discipleship";
import { buildPreSogpShareIntentUrl, type PreSogpShareIntentPlatform } from "@/lib/sogp/share";

import { useDiscipleshipAction } from "../discipleship-check-ins";
import { DiscipleshipSection as SogpActivitySection } from "../discipleship-v3";
import styles from "../discipleship-v3.module.css";
import { ShareIntentButtons } from "../share-intent-buttons";
import { ActionError, ConfirmActionButton, SharePhoneToggle } from "./action-controls";
import { PLATFORMS, iconClass, quietButtonClass, type SelectedGroup } from "./shared";

export function InviteSection({
  group,
  viewerFirstName,
  preview,
}: {
  group: SelectedGroup;
  viewerFirstName: string;
  preview: boolean;
}) {
  const message = buildDiscipleshipShareMessage(viewerFirstName);
  const hrefs = Object.fromEntries(
    PLATFORMS.map((platform) => [
      platform,
      buildPreSogpShareIntentUrl({ platform, postUrl: group.inviteUrl, message }),
    ]),
  ) as Record<PreSogpShareIntentPlatform, string>;
  const regenerate = useDiscipleshipAction(preview);

  return (
    <SogpActivitySection
      title="Invite someone to your group"
      description={`Share ${group.name}'s invitation. Membership starts only after they explicitly accept.`}
      icon={<LinkIcon className={iconClass} strokeWidth={2} />}
    >
      <ShareIntentButtons
        appearance="dashboard"
        hrefs={hrefs}
        copyValue={group.inviteUrl}
        nativeShare={{ title: "Join my SOGP discipleship group", text: message, url: group.inviteUrl }}
      />
      <details className={styles.inviteDetails}>
        <summary>Invitation link and privacy settings</summary>
        <div>
          <p className="break-all rounded-sm border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-700">
            {group.inviteUrl}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3">
            <SharePhoneToggle
              id="leader-shares-phone"
              label="Let this group's disciples contact me on WhatsApp"
              initial={group.leaderSharesPhone}
              preview={preview}
              onChange={(sharesPhone) => setLeaderSharesPhoneAction({ groupId: group.id, sharesPhone })}
            />
            <ConfirmActionButton
              action={regenerate}
              question="Create a new link for this group? Its old link will stop working."
              run={() => regenerateInviteLinkAction({ groupId: group.id })}
              className={quietButtonClass}
            >
              Create a new link
            </ConfirmActionButton>
          </div>
          <ActionError error={regenerate.error} />
        </div>
      </details>
    </SogpActivitySection>
  );
}
