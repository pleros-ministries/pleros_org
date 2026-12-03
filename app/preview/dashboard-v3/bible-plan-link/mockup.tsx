"use client";
import { useState, type ReactNode } from "react";
import { BookOpenIcon, CheckIcon, ChevronRightIcon, PencilIcon, XIcon } from "lucide-react";

import { Stepper, sheetStyles as s } from "@/components/community/report/report-sheet";

/** One drawer, drawn in place (not floating), so the three options sit side by side. */
function Sheet({ label, note, children, footer }: { label: string; note: string; children: ReactNode; footer?: ReactNode }) {
  return <section className="grid content-start gap-3">
    <div className="px-1"><p className="m-0 text-[13px] font-medium">{label}</p><p className="m-0 text-[12px] leading-[17px] text-(--color-text-muted)">{note}</p></div>
    <div className={s.sheet} style={{ maxHeight: "none", borderRadius: 18, boxShadow: "0 1px 2px rgb(15 23 40 / 6%), 0 14px 32px rgb(15 23 40 / 10%)" }}>
      <span className={s.grab} aria-hidden="true" />
      <div className={s.head}>
        <div className={s.headCopy}><h2>Bible reading</h2><p className={s.muted}>Wednesday 2 December</p></div>
        <span className={s.close} aria-hidden="true"><XIcon className="size-4" /></span>
      </div>
      <div className={s.body}>{children}</div>
      {footer ? <div className={s.foot}>{footer}</div> : null}
    </div>
  </section>;
}

function Today({ children }: { children?: ReactNode }) {
  return <div className={s.today}>
    <span>Today on your plan · 5 a day</span>
    <h3>Isaiah 63 – Jeremiah 1</h3>
    <p>Day 38 · 190 chapters read since you started</p>
    {children}
  </div>;
}

function Rest() {
  const [count, setCount] = useState(5);
  return <>
    <button type="button" className={s.primary}><CheckIcon className="size-4" aria-hidden="true" />I read Isaiah 63 – Jeremiah 1</button>
    <div className={s.field}>
      <span className={s.label}>Read a different amount? <em>Optional</em></span>
      <Stepper label="Chapters read" value={count} min={1} max={20} onChange={setCount} unit={["chapter", "chapters"]} detail="Isaiah 63 – Jeremiah 1" />
      <p className={s.hint}>Your next reading starts after Jeremiah 1.</p>
    </div>
  </>;
}

export function BiblePlanLinkMockup() {
  return <div className="mx-auto grid w-full max-w-[1160px] gap-8 px-4 pt-2 pb-10 md:grid-cols-2 xl:grid-cols-4">
    <Sheet label="Today" note="“Change plan” is a small link in the footer, easy to miss." footer={<button type="button" className={s.quiet}>Change plan</button>}>
      <Today />
      <Rest />
    </Sheet>

    <Sheet label="A · Your plan as a row (recommended)" note="The plan has its own row under the reading: what it is, and Change as a real button. Footer goes.">
      <Today />
      <Rest />
      <div className="flex items-center gap-3 rounded-[12px] border border-(--color-line) bg-white px-3 py-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e4ebfd] text-[#2331ae]" aria-hidden="true"><BookOpenIcon className="size-[17px]" /></span>
        <span className="grid min-w-0 flex-1"><b className="text-[13.5px] font-medium leading-[19px]">Your reading plan</b><span className="text-[12px] leading-[17px] text-(--color-text-muted)">5 chapters a day</span></span>
        <button type="button" className="h-8 shrink-0 rounded-[10px] border border-(--dashboard-panel-edge,#e2e5ea) bg-white px-3 text-[12.5px] font-medium text-(--color-community-blue)">Change</button>
      </div>
    </Sheet>

    <Sheet label="B · Edit on the reading card" note="A pencil chip on the blue card, where the plan is named. Compact, but smaller to tap.">
      <div className="relative">
        <Today />
        <button type="button" className="absolute right-2.5 top-2.5 inline-flex h-8 items-center gap-1.5 rounded-full bg-white/80 px-3 text-[12px] font-medium text-[#2331ae]"><PencilIcon className="size-3.5" aria-hidden="true" />Edit plan</button>
      </div>
      <Rest />
    </Sheet>

    <Sheet label="C · Footer, as a button" note="Keeps the footer, but Change plan becomes an outlined button with an arrow." footer={<button type="button" className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[12px] border border-(--dashboard-panel-edge,#e2e5ea) bg-white text-[14px] font-medium text-(--color-community-blue)">Change my reading plan<ChevronRightIcon className="size-4" aria-hidden="true" /></button>}>
      <Today />
      <Rest />
    </Sheet>
  </div>;
}
