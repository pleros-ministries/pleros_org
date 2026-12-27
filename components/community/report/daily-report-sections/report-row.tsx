"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, PlayIcon, PlusIcon } from "lucide-react";

import { FAMILY_LOOK } from "@/components/dashboard/v3/home-look";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import type { HomeFamily } from "@/lib/dashboard/home-tasks";
import { playHref } from "@/lib/sogp/play-href";
import styles from "../daily-report-sections.module.css";

type ControlKind = "check" | "done" | "plus" | "go" | "play" | "more";
const GLYPH: Record<ControlKind, ReactNode> = { check: null, done: <CheckIcon strokeWidth={3} />, plus: <PlusIcon strokeWidth={2.4} />, go: <ChevronRightIcon strokeWidth={2.4} />, play: <PlayIcon />, more: <ChevronDownIcon strokeWidth={2.4} /> };

/** The one round control on a row, as on You Home: a button, a link, or a quiet tick when nothing can be done. */
export function Control({ kind, label, onClick, href, expanded }: { kind: ControlKind; label: string; onClick?: () => void; href?: string; expanded?: boolean }) {
  if (href) return <Link href={kind === "play" ? playHref(href) : href} className={rows.control} data-kind={kind} aria-label={label}><i>{GLYPH[kind]}</i></Link>;
  if (!onClick) return kind === "done" ? <span className={rows.control} data-kind="done" role="img" aria-label={label}><i>{GLYPH.done}</i></span> : null;
  return <button type="button" className={rows.control} data-kind={kind} aria-label={label} aria-expanded={expanded} onClick={onClick}><i>{GLYPH[kind]}</i></button>;
}

/** The row's title over its line: a link, or a button that opens its pop-up (off when nothing opens). */
function RowWords({ title, line, href, onOpen }: { title: string; line: string; href?: string; onOpen?: () => void }) {
  const words = <><b>{title}</b><span>{line}</span></>;
  if (href) return <Link href={href} className={rows.words}>{words}</Link>;
  return <button type="button" className={rows.words} onClick={onOpen} disabled={!onOpen}>{words}</button>;
}

/** Steps folding open under a row, as on You Home (the watches; share and report). */
function RowFold({ open, children }: { open: boolean; children: ReactNode }) {
  return <div className={rows.fold} data-open={open ? "" : undefined} inert={!open || undefined}><div><ul className={rows.subs}>{children}</ul></div></div>;
}

/**
 * A report part as You Home's row (user, 12 December 2026): its number in its group's colour, the title over
 * one line, one round control; tapping the words opens its pop-up. `extra` sits under the words ("None today");
 * `children` under the whole row (saved entries with Edit and Remove).
 */
export function ReportRow({ number, family, title, line, done, control, onOpen, href, extra, children, subs, unfolded }: {
  number: number; family: HomeFamily; title: string; line: string; done: boolean; control?: ReactNode; onOpen?: () => void; href?: string; extra?: ReactNode; children?: ReactNode;
  /** Steps folding open under the row, as on You Home (the watches; share and report). */
  subs?: ReactNode; unfolded?: boolean;
}) {
  const look = FAMILY_LOOK[family];
  return <li className={rows.row} data-done={done ? "" : undefined}>
    <div className={rows.main}>
      <span className={rows.number} style={{ background: look.tile, color: look.number }} aria-hidden="true">{number}</span>
      <div className={styles.words}>
        <RowWords title={title} line={line} href={href} onOpen={onOpen} />
        {extra}
      </div>
      {control}
    </div>
    {subs ? <RowFold open={Boolean(unfolded)}>{subs}</RowFold> : null}
    {children ? <div className={styles.under}>{children}</div> : null}
  </li>;
}

/** A group's pill, as on You Home: its icon, name and how far it has got. */
export function GroupPill({ family, label, note }: { family: HomeFamily; label: string; note: string }) {
  const look = FAMILY_LOOK[family], Icon = look.icon;
  return <li aria-hidden="true" className={rows.pill} style={{ "--bg": look.bg, "--fg": look.fg } as CSSProperties}><Icon strokeWidth={2} />{label}<small>· {note}</small></li>;
}

/** Yes or No for a part not yet answered: Yes opens its pop-up (or form), No asks for the reason. */
export function YesNo({ label, onNo, onYes, yesHref }: { label: string; onNo: () => void; onYes?: () => void; yesHref?: string }) {
  return <span className={styles.yesNo} role="group" aria-label={label}>
    <button type="button" className={styles.yn} onClick={onNo}>No</button>
    {yesHref ? <Link href={yesHref} className={styles.yn} data-yes="">Yes</Link> : <button type="button" className={styles.yn} data-yes="" onClick={onYes}>Yes</button>}
  </span>;
}

/** A quiet link under a row's words ("Add another", "None today"). */
export function QuietAction({ onClick, href, children }: { onClick?: () => void; href?: string; children: ReactNode }) {
  if (href) return <Link href={href} className={styles.none}>{children}</Link>;
  return <button type="button" className={styles.none} onClick={onClick}>{children}</button>;
}
