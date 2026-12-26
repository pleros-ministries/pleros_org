"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";
import { BellOffIcon, CheckIcon, ChevronRightIcon, MessageCircleQuestionIcon, UserMinusIcon } from "lucide-react";

import { setOversightUpdateDone } from "@/app/(site)/dashboard/community/_actions/oversight-actions";
import styles from "@/components/community/discipleship/discipleship-group.module.css";
import type { GroupOversightData } from "@/lib/db/queries/group-oversight";
import type { OversightUpdate } from "@/lib/db/queries/oversight-updates";

import { EmptyPanel, Header } from "./parts";

type View = "todo" | "done";

const UPDATE_ICON: Record<OversightUpdate["kind"], [ReactNode, string, string]> = {
  silent: [<BellOffIcon key="i" className="size-4" strokeWidth={2.2} />, "#f6dcdc", "#9b2c2c"],
  question: [<MessageCircleQuestionIcon key="i" className="size-4" strokeWidth={2.2} />, "#fde3cf", "#7a3a10"],
  left: [<UserMinusIcon key="i" className="size-4" strokeWidth={2.2} />, "#e4ebfd", "#2331ae"],
};

/** The updates with Done applied at once; a failed save rolls back and leaves a message. */
function useUpdatesDone(initial: OversightUpdate[]) {
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const [updates, setOptimistic] = useOptimistic(initial, (current, change: { key: string; done: boolean }) => current.map(update => update.key === change.key ? { ...update, done: change.done } : update));
  const toggle = (key: string, done: boolean) => start(async () => {
    setError(null);
    setOptimistic({ key, done });
    const result = await setOversightUpdateDone(key, done).catch(() => ({ ok: false as const, error: "Couldn’t save that. Try again." }));
    if (!result.ok) setError(result.error);
  });
  return { updates, error, toggle };
}

/** Line tabs, so they don't read as a second set of Oversight's own tabs above (user, 26 December 2026). */
function ViewTabs({ view, onView, open, done }: { view: View; onView: (view: View) => void; open: number; done: number }) {
  return <div className="flex gap-6 border-b border-[var(--color-line,#e7e9ec)] px-0.5" role="tablist" aria-label="Show">
    {([["todo", `To do · ${open}`], ["done", `Done · ${done}`]] as const).map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={view === key} onClick={() => onView(key)}
      className={`-mb-px inline-flex h-10 items-center border-b-2 text-[13.5px] font-medium transition-colors ${view === key ? "border-[var(--color-community-blue)] text-[var(--color-community-ink)]" : "border-transparent text-[var(--color-community-muted)]"}`}>{label}</button>)}
  </div>;
}

function UpdateRow({ update, onToggle }: { update: OversightUpdate; onToggle: (key: string, done: boolean) => void }) {
  const [icon, bg, ink] = UPDATE_ICON[update.kind];
  return <li><div className={styles.row} style={{ alignItems: "flex-start", gap: 14, padding: "16px 14px" }}>
    <span className="grid size-10 shrink-0 place-items-center self-start rounded-[11px]" style={{ background: bg, color: ink, marginTop: -2 }} aria-hidden="true">{icon}</span>
    <span className={`${styles.rowCopy} gap-1`}>
      <span className={styles.rowTitle} style={{ whiteSpace: "normal", fontSize: 14, lineHeight: "20px" }}>{update.title}</span>
      <span className={styles.rowMeta} style={{ whiteSpace: "normal", lineHeight: "18px" }}>{update.detail}</span>
      <span className="mt-3 flex gap-2">
        <Link href={update.href} className={`${styles.btn} ${styles.mini} no-underline`}>Open<ChevronRightIcon className="size-3.5" strokeWidth={2.2} aria-hidden="true" /></Link>
        {update.done
          ? <button type="button" className={`${styles.btn} ${styles.mini}`} onClick={() => onToggle(update.key, false)}>Not done</button>
          : <button type="button" className={`${styles.btn} ${styles.mini}`} data-primary="" onClick={() => onToggle(update.key, true)} aria-label={`Mark done: ${update.title}`}><CheckIcon className="size-3.5" strokeWidth={2.4} aria-hidden="true" />Done</button>}
      </span>
    </span>
  </div></li>;
}

/** Updates: the old "Needs you", oldest first; Done moves one to the Done list, and back. */
export function OversightUpdates({ data, updates: initial }: { data: GroupOversightData; updates: OversightUpdate[] }) {
  const [view, setView] = useState<View>("todo");
  const { updates, error, toggle } = useUpdatesDone(initial);
  const open = updates.filter(update => !update.done);
  const rows = view === "todo" ? open : updates.filter(update => update.done);
  return <div className={styles.page}>
    <Header data={data} updates={open.length} />
    <ViewTabs view={view} onView={setView} open={open.length} done={updates.length - open.length} />
    {error ? <p className={styles.rowMeta} role="alert" style={{ color: "#9b2c2c" }}>{error}</p> : null}
    {rows.length ? <div className={styles.panel}><ul className={styles.list}>{rows.map(update => <UpdateRow key={update.key} update={update} onToggle={toggle} />)}</ul></div>
      : <EmptyPanel>{view === "todo" ? "You’re all caught up." : "Nothing ticked off yet."}</EmptyPanel>}
    <p className={styles.note}>Only the people you lead. Tap Done when you’ve dealt with one.</p>
  </div>;
}
