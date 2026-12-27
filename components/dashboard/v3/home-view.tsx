"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CheckIcon, CopyIcon, Share2Icon, UserPlusIcon } from "lucide-react";
import type { DashboardHomeData, HomeSogp } from "@/lib/dashboard/home";
import type { PendingGroupInvite } from "@/lib/sogp/pending-group-invite";
import { HomeTasks } from "./home-tasks";
import { buildReferralShareMessage } from "@/lib/sogp/referral";
import { LeaderboardPreview } from "@/components/sogp/learning/leaderboard-preview";
import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import styles from "./dashboard.module.css";


function ActionRow({ href, icon, tone, title, children, action, prefetch, onClick }: { href?: string; icon: ReactNode; tone: [string, string]; title: ReactNode; children?: ReactNode; action: string; prefetch?: false; onClick?: () => void }) {
  return <li className={styles.homeActionRow}>
    <span className={styles.homeActionIcon} style={{ background: tone[0], color: tone[1] }} aria-hidden="true">{icon}</span>
    <span className={styles.homeActionCopy}><b>{title}</b>{children}</span>
    {onClick
      ? <button type="button" className={styles.homeActionButton} onClick={onClick}>{action}</button>
      : <Link href={href!} prefetch={prefetch} className={styles.homeActionButton}>{action}</Link>}
  </li>;
}

/** Invite someone as its own panel (Pastor, 20 October): the link and code to copy, and Share. Sharing never assigns or invites by itself. */
function InvitePanel({ invite }: { invite: NonNullable<HomeSogp["invite"]> }) {
  const [copied, setCopied] = useState<"link" | "code" | null>(null);
  const [open, setOpen] = useState(false);
  const copy = async (kind: "link" | "code") => {
    try { await navigator.clipboard.writeText(kind === "link" ? invite.url : invite.code); setCopied(kind); window.setTimeout(() => setCopied(null), 2000); } catch { setCopied(null); }
  };
  const share = async () => {
    const text = `${buildReferralShareMessage()} ${invite.url}`;
    try { if (navigator.share) { await navigator.share({ title: "Join me in SOGP", text, url: invite.url }); return; } } catch { return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };
  const copyButton = (kind: "link" | "code") => <button type="button" className={styles.homeInviteCopy} onClick={() => copy(kind)} aria-label={kind === "link" ? "Copy your link" : "Copy your code"}>
    {copied === kind ? <><CheckIcon className="size-3.5" strokeWidth={2.4} aria-hidden="true" />Copied</> : <><CopyIcon className="size-3.5" strokeWidth={2.2} aria-hidden="true" />Copy</>}
  </button>;
  return <section className={styles.homeSection} aria-labelledby="home-invite-heading">
    <div className={styles.homeSectionHeader}>
      <h2 id="home-invite-heading">Invite someone to Pleros</h2>
      <Link href="/dashboard/sogp/referrals" className={styles.textAction}>{invite.joined ? `${invite.joined} joined` : "Who joined"}</Link>
    </div>
    {/* One row; the link, code and Share open in a drawer (user, 2 December 2026). */}
    <ul className={styles.homeActions}>
      <ActionRow icon={<UserPlusIcon className="size-4" strokeWidth={2} />} tone={["#f6d9de", "#5e2236"]} title="Share your link" action="Share" onClick={() => setOpen(true)}>
        <span>Walk with them through SOGP</span>
      </ActionRow>
    </ul>
    {open ? <ReportSheet title="Invite someone to Pleros" subtitle="Share your link and walk with them through SOGP" onClose={() => setOpen(false)}
      footer={() => <button type="button" className={sheetStyles.primary} style={{ gap: 7 }} onClick={share}><Share2Icon className="size-4" strokeWidth={2.2} aria-hidden="true" />Share your link</button>}>
      {() => <div className={styles.homeInvite}>
        <div className={styles.homeInviteField}>
          <span className={styles.homeInviteValue}><b>{invite.url.replace(/^https?:\/\//, "")}</b><span>Your link</span></span>
          {copyButton("link")}
        </div>
        <div className={styles.homeInviteField}>
          <span className={styles.homeInviteValue}><b>{invite.code}</b><span>Your code</span></span>
          {copyButton("code")}
        </div>
      </div>}
    </ReportSheet> : null}
  </section>;
}

export function DashboardHomeView({ name, data, groupInvite = null }: { name?: string; data: DashboardHomeData; groupInvite?: PendingGroupInvite | null }) {
  const sogp = data.sogp;

  return <div className={`${styles.content} ${styles.homeContent}`}>
    {/* Today's tasks in God's purpose, numbered (Pastor, 6 December 2026): the teaching is one of them,
        and "Check in with your community" left for Community. */}
    <div className={styles.homeMain}>
      <HomeTasks data={data} name={name} groupInvite={groupInvite} />
    </div>
    <div className={styles.homeSide}>
      {sogp?.invite ? <InvitePanel invite={sogp.invite} /> : null}
      {/* The month's board, for everyone signed in, last on the page (Pastor, 2 December 2026). */}
      {data.leaderboard?.top.length ? <div className={styles.homeSection}><LeaderboardPreview board={data.leaderboard} id="home-leaderboard" dense month={data.leaderboard.month} /></div> : null}
    </div>
  </div>;
}
