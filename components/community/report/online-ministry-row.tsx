"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon } from "lucide-react";

import { saveNoReasonAction } from "@/app/(site)/dashboard/community/_actions/report-answer-actions";
import { saveOnlineMinistryAction } from "@/app/(site)/dashboard/community/_actions/report-popup-actions";
import { ONLINE_PLATFORMS, onlineLine } from "@/lib/community/online-ministry";
import { ReasonSheet, ShareChoice, reasonForDay } from "./answer-sheets";
import { ReportSheet, sheetStyles } from "./report-sheet";
import { ShareLearningProgressDialog } from "@/components/sogp/share-learning-progress-dialog";
import { SogpQueryProvider } from "@/components/sogp/sogp-query-provider";
import { Control, QuietAction, ReportRow, YesNo } from "./daily-report-sections/report-row";

type DayWord = "today" | "this day";
const SAVE_FAILED = "Couldn’t save that. Check your connection and try again.";

/**
 * Online ministry's Yes (Pastor and user, 11 December 2026): where someone shared the word online on a day,
 * as a sheet of chips, with Share what you learnt offered under them (user, 16 December 2026). Sharing saves
 * what's picked on the way.
 */
export function OnlineMinistrySheet({ initial, dayWord, onClose, onSave, onShare }: { initial: string[]; dayWord: string; onClose: () => void; onSave: (platforms: string[]) => void; onShare?: (platforms: string[]) => void }) {
  const [draft, setDraft] = useState<string[]>(initial);
  const toggle = (key: string) => setDraft(list => list.includes(key) ? list.filter(item => item !== key) : [...list, key]);
  return <ReportSheet title="Online ministry" subtitle={`Where did you share the word online ${dayWord}?`} onClose={onClose}
    footer={close => <button type="button" className={sheetStyles.primary} onClick={() => { onSave(draft); close(); }}>{draft.length || initial.length ? "Save" : "Done"}</button>}>
    {() => <>
      <div className="flex flex-wrap gap-2">{ONLINE_PLATFORMS.map(platform => {
        const on = draft.includes(platform.key);
        return <button key={platform.key} type="button" className={sheetStyles.chip} aria-pressed={on} onClick={() => toggle(platform.key)}>
          {on ? <CheckIcon className="size-3.5" strokeWidth={2.6} aria-hidden="true" /> : null}<span>{platform.label}</span>
        </button>;
      })}</div>
      {onShare ? <ShareChoice dayWord={dayWord === "today" ? "today" : "this day"} onClick={() => onShare(draft)} /> : null}
    </>}
  </ReportSheet>;
}

/**
 * Online ministry answered Yes or No, as Evangelism, Discipleship and Meetings are (user, 16 December 2026),
 * on You Home and My reports alike. Yes opens where you shared, No asks for a reason, and both offer Share
 * what you learnt; once answered, the row shows what was said with Share what you learnt under it. Every save
 * shows at once and rolls back with a message if it fails. It never changes the Ministry status. A preview
 * shows the answers without saving.
 */
export function OnlineMinistryRow({ number, dateKey, saved, reason = null, writable, dayWord, canShare = false, preview = false, onAnswered }: {
  number: number; dateKey: string; saved: string[];
  /** The reason given for No, if any. */
  reason?: string | null;
  writable: boolean; dayWord: string; canShare?: boolean; preview?: boolean;
  /** Told whenever the shown answer changes, so a page can count it (You Home). */
  onAnswered?: (answered: boolean) => void;
}) {
  const router = useRouter();
  const day: DayWord = dayWord === "today" ? "today" : "this day";
  const [shown, setShown] = useState<{ from: [string[], string | null]; platforms: string[]; reason: string | null }>({ from: [saved, reason], platforms: saved, reason });
  // Fresh data from the server takes over.
  const fresh = shown.from[0] === saved && shown.from[1] === reason;
  const platforms = fresh ? shown.platforms : saved, no = fresh ? shown.reason : reason;
  const [open, setOpen] = useState<null | "yes" | "no" | "share">(null);
  // The share pop-up mounts the first time it opens, then stays so it can animate shut.
  const [shareMounted, setShareMounted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const show = (next: { platforms: string[]; reason: string | null }) => {
    setShown({ from: [saved, reason], ...next });
    onAnswered?.(next.platforms.length > 0 || Boolean(next.reason));
  };
  const attempt = (next: { platforms: string[]; reason: string | null }, save: () => Promise<{ ok: boolean; error?: string }>) => {
    const before = { platforms, reason: no };
    show(next);
    setError(null);
    if (preview) return;
    void save().catch(() => ({ ok: false, error: SAVE_FAILED })).then(result => {
      if (result.ok) router.refresh();
      else { show(before); setError(result.error ?? SAVE_FAILED); }
    });
  };
  const saveYes = (list: string[]) => {
    if (list.join() === platforms.join() && (list.length || !no)) return;
    attempt({ platforms: list, reason: list.length ? null : no }, () => saveOnlineMinistryAction({ dateKey, platforms: list }));
  };
  const saveNo = (text: string) => attempt({ platforms: [], reason: text }, () => saveNoReasonAction({ dateKey, part: "online", reason: text }));
  const share = () => { setShareMounted(true); setOpen("share"); };
  const shareLink = writable && canShare ? <QuietAction onClick={share}>Share what you learnt</QuietAction> : undefined;

  const question = `Did you do any online ministry ${dayWord}?`;
  let line: string, done = true, control: React.ReactNode, onOpen: (() => void) | undefined, extra: React.ReactNode = shareLink;
  if (platforms.length) {
    line = onlineLine(platforms) ?? "Shared online";
    onOpen = writable ? () => setOpen("yes") : undefined;
    control = <Control kind="done" label={writable ? "Change where you shared" : "Reported"} onClick={onOpen} />;
  } else if (no) {
    line = reasonForDay(no, dayWord);
    onOpen = writable ? () => setOpen("no") : undefined;
    control = <Control kind="done" label={writable ? "Change your answer" : "Nothing to report"} onClick={onOpen} />;
  } else if (!writable) {
    line = "Not answered"; done = false; extra = undefined;
  } else {
    line = question; done = false; extra = undefined;
    onOpen = () => setOpen("yes");
    control = <YesNo label={question} onNo={() => setOpen("no")} onYes={() => setOpen("yes")} />;
  }

  // The sheets are fixed to the screen, so they sit with the quiet link; the row's foot holds only an error.
  const sheets = <>
    {open === "yes" ? <OnlineMinistrySheet initial={platforms} dayWord={dayWord} onClose={() => setOpen(null)} onSave={saveYes}
      onShare={canShare ? list => { if (list.length) saveYes(list); share(); } : undefined} /> : null}
    {open === "no" ? <ReasonSheet part="online" initial={no ?? undefined} dayWord={day} onClose={() => setOpen(null)} onSave={saveNo}
      onYes={() => setOpen("yes")} onShare={canShare ? text => { if (text) saveNo(text); share(); } : undefined} /> : null}
    {shareMounted ? <SogpQueryProvider><ShareLearningProgressDialog open={open === "share"} onOpenChange={next => { if (!next) setOpen(null); }} track="sogp" /></SogpQueryProvider> : null}
  </>;
  return <ReportRow number={number} family="ministry" title="Online ministry" line={line} done={done} control={control} onOpen={onOpen} extra={<>{extra}{sheets}</>}>
    {error ? <p role="alert" className="text-[12.5px] text-[#a15c12]">{error}</p> : null}
  </ReportRow>;
}
