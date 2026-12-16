"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronDownIcon, ChevronRightIcon, LayersIcon } from "lucide-react";

import styles from "@/components/community/discipleship/discipleship-group.module.css";
import { Initials } from "@/components/community/discipleship/shared";
import { groupIcon } from "@/components/community/groups/group-hero";
import type { GroupOversightData, GroupOversightPerson } from "@/lib/db/queries/group-oversight";

import { OversightHeader } from "../oversight-nav";
import { INDENT } from "./row-styles";
import { AMBER, alsoIn, first, headerSub, plural, reportHref, reportSummary, reported, withUnder } from "./model";

/** The small pieces Oversight's views share: rows, counts, status words and section furniture. */

export function GroupIcon({ index }: { index: number }) {
  return <span className="size-10 shrink-0 rounded-[10px] bg-cover bg-center" style={{ backgroundColor: index % 2 ? "#e6ecfc" : "#e3d8f8", ...groupIcon(index % 2 ? "leading-slate" : "leading") }} aria-hidden="true" />;
}

/**
 * The day's rate as one chip, "2/3 reported" (user, 16 December 2026), its
 * colour saying how complete it is: green when everyone's in, amber part-way,
 * red when no one has reported.
 */
const RATE_TONES = {
  all: { background: "#dcefe3", color: "#1f5a2e", dot: "#2c8a4b" },
  part: { background: "#fdf0dc", color: "#8a4b08", dot: "#e08a12" },
  none: { background: "#fde4e1", color: "#9b2c22", dot: "#d9483b" },
} as const;

export function Rate({ members }: { members: GroupOversightPerson[] }) {
  if (!members.length) return <span className={`${styles.rowMeta} shrink-0`}>No one yet</span>;
  const done = members.filter(reported).length;
  const tone = RATE_TONES[done === members.length ? "all" : done ? "part" : "none"];
  return <span className="inline-flex h-5 shrink-0 items-center gap-1.5 rounded-[6px] px-2 text-[11.5px] leading-none font-medium tabular-nums whitespace-nowrap" style={{ background: tone.background, color: tone.color }}>
    <i className="size-1.5 rounded-full" style={{ background: tone.dot }} aria-hidden="true" />{done}/{members.length} reported
  </span>;
}

/** A small dot and a word: green when it's in, amber when it's missing. */
export function Dot({ ok, label }: { ok: boolean; label: string }) {
  return <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] leading-4" style={{ color: ok ? "var(--color-community-green-ink)" : AMBER }}>
    <i className="size-1.5 rounded-full" style={{ background: ok ? "var(--color-community-green-ink)" : "#d98a1f" }} aria-hidden="true" />{label}
  </span>;
}

/** The day's report in a few words: only what's missing is named. Nil counts as in. */
export function ReportLine({ person }: { person: GroupOversightPerson }) {
  const { ok, label } = reportSummary(person);
  return <Dot ok={ok} label={label} />;
}

export function RowChevron() {
  return <ChevronRightIcon className={`${styles.chev} size-4`} strokeWidth={2} />;
}

export function SectionTitle({ title, meta }: { title: string; meta?: ReactNode }) {
  return <div className={styles.sectionTitle}><h2>{title}</h2>{meta != null ? <span className={styles.rowMeta}>{meta}</span> : null}</div>;
}

export function EmptyPanel({ children }: { children: ReactNode }) {
  return <p className={`${styles.panel} ${styles.empty}`}>{children}</p>;
}

/** A row that drops down: what it is, the day's rate, and a chevron that turns. */
export function DropRow({ open, onToggle, members, children }: { open: boolean; onToggle: () => void; members: GroupOversightPerson[]; children: ReactNode }) {
  return <button type="button" className={`${styles.row} w-full text-left`} aria-expanded={open} onClick={onToggle}>
    {children}
    <Rate members={members} />
    <ChevronDownIcon className={`${styles.chev} size-4 transition-transform ${open ? "rotate-180" : ""}`} strokeWidth={2} />
  </button>;
}

/** A quiet link with a small chevron after it. */
export function QuietLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} prefetch={false} className={`${styles.quiet} inline-flex items-center gap-0.5`}>{children}<ChevronRightIcon className="size-3.5" strokeWidth={2.2} aria-hidden="true" /></Link>;
}

/** Back one step, with the chevron turned round. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className={`${styles.quiet} inline-flex items-center gap-1`}>
    <ChevronRightIcon className="size-3.5 rotate-180" strokeWidth={2.2} aria-hidden="true" />{children}
  </Link>;
}

/** A member with the day's report and the other groups they sit in, opening their report. */
export function MemberReportRow({ person, groupId, indent = false }: { person: GroupOversightPerson; groupId: number; indent?: boolean }) {
  const shared = alsoIn(person, groupId);
  return <li><Link href={reportHref(person.userId)} className={styles.row} style={indent ? INDENT : undefined}>
    <Initials name={person.name} />
    <span className={`${styles.rowCopy} gap-1`}><span className={styles.rowTitle}>{person.name}</span><ReportLine person={person} />{shared ? <span className={styles.rowMeta}>{shared}</span> : null}</span>
    <RowChevron />
  </Link></li>;
}

/** Where you are when you've opened someone's groups: back one step, then whose groups these are. */
export function Trail({ data, tab, extra = "" }: { data: GroupOversightData; tab: string; extra?: string }) {
  if (!data.under) return null;
  const back = data.under.backTo;
  return <div className="grid gap-1">
    <BackLink href={withUnder(tab, back?.userId, extra)}>{back ? `Back to ${first(back.name)}’s groups` : "Back to your groups"}</BackLink>
    <span className="font-[family-name:var(--font-dashboard-heading)] text-[17px] leading-6 font-medium">{first(data.under.name)}’s groups</span>
  </div>;
}

export function Header({ data, updates }: { data: GroupOversightData; updates: number }) {
  return <OversightHeader sub={headerSub(data)} updates={updates} under={data.under?.userId} />;
}

/** Every other group (Pastor) or the other groups in your branches, as one row opening its own page. */
export function AcrossPanel({ heading, title, href, groups, people, rateOf }: { heading: string; title: string; href: string; groups: number; people: number; /** Their members, when the row shows the day's rate. */ rateOf?: GroupOversightPerson[] }) {
  return <>
    <SectionTitle title={heading} />
    <div className={styles.panel}>
      <Link href={href} className={styles.row}>
        <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-[#e4ebfd] text-[#2331ae]" aria-hidden="true"><LayersIcon className="size-[18px]" strokeWidth={2} /></span>
        <span className={styles.rowCopy}><span className={styles.rowTitle}>{title}</span><span className={styles.rowMeta}>{plural(groups, "group")} · {plural(people, "person")}</span></span>
        {rateOf ? <Rate members={rateOf} /> : null}
        <RowChevron />
      </Link>
    </div>
  </>;
}
