"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PencilIcon, Trash2Icon, UserPlusIcon } from "lucide-react";

import { closeDiscipleshipGroupAction } from "@/app/(site)/dashboard/sogp/discipleship/_actions";
import { DashboardIcon } from "@/components/dashboard/v3/primitives";
import type { CommunityHomeData } from "@/lib/db/queries/community-home";

import { ActionMenu } from "./action-menu";
import { GroupCard, leadColourways } from "./community-home-cards";
import styles from "./community-home-v3.module.css";
import discipleStyles from "./discipleship/discipleship-group.module.css";

/**
 * A group you lead, with a ··· menu beside it (Pastor, 22 October): rename,
 * invite or delete without opening it. Deleting closes the group; it goes at
 * once and comes back with a message if it can't be closed.
 */
export function LedGroupCards({ groups, newGroupHref, extra }: { groups: CommunityHomeData["ledGroups"]; newGroupHref: string; extra?: React.ReactNode }) {
  const router = useRouter();
  const [gone, setGone] = useState<Set<number>>(() => new Set());
  const [error, setError] = useState<string | null>(null);
  const shown = groups.filter(group => !gone.has(group.groupId));
  const remove = (group: CommunityHomeData["ledGroups"][number]) => {
    const people = group.discipleCount ? ` Its ${group.discipleCount === 1 ? "1 person" : `${group.discipleCount} people`} will leave the group; the people they lead stay with them.` : "";
    if (!window.confirm(`Delete ${group.groupName}? Its invite link stops working.${people} This can’t be undone.`)) return;
    setError(null);
    setGone(current => new Set(current).add(group.groupId));
    void closeDiscipleshipGroupAction({ groupId: group.groupId })
      .catch(() => ({ ok: false as const, error: "Couldn’t delete that group. Check your connection and try again." }))
      .then(result => {
        if (result.ok) { router.refresh(); return; }
        setGone(current => { const next = new Set(current); next.delete(group.groupId); return next; });
        setError(`${group.groupName}: ${result.error}`);
      });
  };
  return <>
    <div className={styles.groupGrid}>
      {shown.map((group, index) => {
        const href = `/dashboard/community/discipleship/${group.groupId}`;
        return <div key={group.groupId} className="relative">
          <GroupCard href={href} prefetch={false} art="leading" colourway={leadColourways[index % leadColourways.length]} title={group.groupName} meta={group.discipleCount ? `${group.discipleCount} ${group.discipleCount === 1 ? "person" : "people"}` : "Invite someone"} />
          {/* The menu sits beside the card's link, never inside it. */}
          <span className="absolute top-2.5 right-2.5 z-[2]">
            <ActionMenu label={`${group.groupName} options`} className="!size-8 !rounded-[10px] bg-white/80" actions={[
              { key: "rename", label: "Rename group", icon: PencilIcon, onSelect: () => router.push(`${href}?panel=rename`) },
              { key: "invite", label: "Invite people", icon: UserPlusIcon, onSelect: () => router.push(`${href}?panel=invite`) },
              // The last group you lead can't be closed, so it offers no Delete.
              ...(shown.length > 1 ? [{ key: "delete", label: "Delete group", icon: Trash2Icon, danger: true, onSelect: () => remove(group) }] : []),
            ]} />
          </span>
        </div>;
      })}
      {extra}
      <Link href={newGroupHref} prefetch={false} className={styles.newGroup}>
        <span className={styles.newGroupIcon}><DashboardIcon name="plus" size={16} /></span>
        New group
      </Link>
    </div>
    {error ? <p role="alert" className={`${discipleStyles.error} mt-2`}>{error}</p> : null}
  </>;
}
