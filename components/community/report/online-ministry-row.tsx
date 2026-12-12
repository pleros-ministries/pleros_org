"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, ChevronDownIcon, PlusIcon, Share2Icon } from "lucide-react";

import { saveOnlineMinistryAction } from "@/app/(site)/dashboard/community/_actions/report-popup-actions";
import { ONLINE_PLATFORMS, onlineLine } from "@/lib/community/online-ministry";
import { ReportSheet, sheetStyles } from "./report-sheet";
import { ShareLearningProgressDialog } from "@/components/sogp/share-learning-progress-dialog";
import { SogpQueryProvider } from "@/components/sogp/sogp-query-provider";
import { FAMILY_LOOK } from "@/components/dashboard/v3/home-look";
import rows from "@/components/dashboard/v3/home-rows.module.css";

/**
 * Online ministry: the places someone shared the word online on a day (Pastor and user, 11 December 2026),
 * as a sheet of chips; shared by Online ministry on You Home and on My reports (its own part, apart from
 * Evangelism, Pastor, second review).
 */
export function OnlineMinistrySheet({ initial, dayWord, onClose, onSave }: { initial: string[]; dayWord: string; onClose: () => void; onSave: (platforms: string[]) => void }) {
  const [draft, setDraft] = useState<string[]>(initial);
  const toggle = (key: string) => setDraft(list => list.includes(key) ? list.filter(item => item !== key) : [...list, key]);
  return <ReportSheet title="Online ministry" subtitle={`Where did you share the word online ${dayWord}?`} onClose={onClose}
    footer={close => <button type="button" className={sheetStyles.primary} onClick={() => { onSave(draft); close(); }}>{draft.length || initial.length ? "Save" : "Done"}</button>}>
    {() => <div className="flex flex-wrap gap-2">{ONLINE_PLATFORMS.map(platform => {
      const on = draft.includes(platform.key);
      return <button key={platform.key} type="button" className={sheetStyles.chip} aria-pressed={on} onClick={() => toggle(platform.key)}>
        {on ? <CheckIcon className="size-3.5" strokeWidth={2.6} aria-hidden="true" /> : null}<span>{platform.label}</span>
      </button>;
    })}</div>}
  </ReportSheet>;
}

/**
 * Online ministry on My reports as on You Home (Pastor and user, 11 December 2026; user, 12 December 2026: a
 * replica of Home): it folds open to Share what you learnt (the card or video pop-up) and Report where you
 * shared (the places sheet). A save shows at once and rolls back with a message if it fails. It never
 * changes the Ministry status. A preview shows what's picked without saving.
 */
export function OnlineMinistryRow({ number, dateKey, saved, writable, dayWord, canShare = false, preview = false }: { number: number; dateKey: string; saved: string[]; writable: boolean; dayWord: string; canShare?: boolean; preview?: boolean }) {
  const router = useRouter();
  const [shown, setShown] = useState<{ from: string[]; value: string[] }>({ from: saved, value: saved });
  // Fresh data from the server takes over.
  const value = shown.from === saved ? shown.value : saved;
  const [open, setOpen] = useState<null | "report" | "share">(null);
  const [unfolded, setUnfolded] = useState(false);
  // The share pop-up mounts the first time it opens, then stays so it can animate shut.
  const [shareMounted, setShareMounted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function save(platforms: string[]) {
    const before = value;
    setShown({ from: saved, value: platforms });
    setError(null);
    if (preview) return;
    void saveOnlineMinistryAction({ dateKey, platforms }).catch(() => ({ ok: false as const, error: "Couldn’t save that. Check your connection and try again." })).then(result => {
      if (result.ok) router.refresh();
      else { setShown({ from: saved, value: before }); setError(result.error); }
    });
  }
  const done = value.length > 0;
  const look = FAMILY_LOOK.ministry;
  const share = () => { setShareMounted(true); setOpen("share"); };
  const folds = writable && canShare;
  const icon = (kind: "done" | "plus" | "share" | "more") => kind === "done" ? <CheckIcon strokeWidth={3} /> : kind === "plus" ? <PlusIcon strokeWidth={2.4} /> : kind === "share" ? <Share2Icon strokeWidth={2.2} /> : <ChevronDownIcon strokeWidth={2.4} />;
  const control = (kind: "done" | "plus" | "share" | "more", label: string, onClick: () => void, expanded?: boolean) =>
    <button type="button" className={rows.control} data-kind={kind} aria-label={label} aria-expanded={expanded} onClick={onClick}><i>{icon(kind)}</i></button>;

  return <li className={rows.row} data-done={done ? "" : undefined}>
    <div className={rows.main}>
      <span className={rows.number} style={{ background: look.tile, color: look.number }} aria-hidden="true">{number}</span>
      <button type="button" className={rows.words} disabled={!writable} onClick={() => folds ? setUnfolded(value => !value) : setOpen("report")}>
        <b>Online ministry</b><span>{onlineLine(value) ?? (writable ? "Share the word online, then say where" : "Not answered")}</span>
      </button>
      {!writable ? done ? <span className={rows.control} data-kind="done" role="img" aria-label="Reported"><i>{icon("done")}</i></span> : null
        : folds ? control("more", unfolded ? "Hide share and report" : "Show share and report", () => setUnfolded(value => !value), unfolded)
        : control(done ? "done" : "plus", "Where you shared the word online", () => setOpen("report"))}
    </div>
    {folds ? <div className={rows.fold} data-open={unfolded ? "" : undefined} inert={!unfolded || undefined}><div><ul className={rows.subs}>
      <li className={rows.sub}><span>Share what you learnt<small>A card or a short video from {dayWord === "today" ? "today" : "that day"}</small></span>{control("share", "Share what you learnt", share)}</li>
      <li className={rows.sub}><span>Report where you shared<small>{onlineLine(value) ?? "WhatsApp, TikTok and the rest"}</small></span>{control(done ? "done" : "plus", "Report where you shared", () => setOpen("report"))}</li>
    </ul></div></div> : null}
    {error ? <p role="alert" className={rows.error}>{error}</p> : null}
    {open === "report" ? <OnlineMinistrySheet initial={value} dayWord={dayWord} onClose={() => setOpen(null)} onSave={save} /> : null}
    {shareMounted ? <SogpQueryProvider><ShareLearningProgressDialog open={open === "share"} onOpenChange={next => { if (!next) setOpen(null); }} track="sogp" /></SogpQueryProvider> : null}
  </li>;
}
