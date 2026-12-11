"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, ChevronRightIcon } from "lucide-react";

import { saveOnlineMinistryAction } from "@/app/(site)/dashboard/community/_actions/report-popup-actions";
import { ONLINE_PLATFORMS, onlineLine } from "@/lib/community/online-ministry";
import { ReportSheet, sheetStyles } from "./report-sheet";
import styles from "./daily-report-sections.module.css";

/**
 * Evangelism online on My reports (Pastor and user, 11 December 2026): "Where did you share the word online?",
 * the broadcast half of evangelism (WhatsApp, TikTok and the rest), as a row in the Ministry card opening a sheet of places.
 * A save shows at once and rolls back with a message if it fails. It never changes the Ministry status.
 */
export function OnlineMinistryRow({ dateKey, saved, writable, dayWord }: { dateKey: string; saved: string[]; writable: boolean; dayWord: string }) {
  const router = useRouter();
  const [shown, setShown] = useState<{ from: string[]; value: string[] }>({ from: saved, value: saved });
  // Fresh data from the server takes over.
  const value = shown.from === saved ? shown.value : saved;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>(value);
  const [error, setError] = useState<string | null>(null);

  function save(close: () => void) {
    const before = value;
    setShown({ from: saved, value: draft });
    setError(null);
    close();
    void saveOnlineMinistryAction({ dateKey, platforms: draft }).catch(() => ({ ok: false as const, error: "Couldn’t save that. Check your connection and try again." })).then(result => {
      if (result.ok) router.refresh();
      else { setShown({ from: saved, value: before }); setError(result.error); }
    });
  }
  const toggle = (key: string) => setDraft(list => list.includes(key) ? list.filter(item => item !== key) : [...list, key]);
  const done = value.length > 0;

  return <>
    <div className={styles.row}>
      <button type="button" className={styles.rowButton} disabled={!writable} onClick={() => { setDraft(value); setOpen(true); }}>
        <span className={styles.tick} data-on={done ? "" : undefined} aria-hidden="true">{done ? <CheckIcon className="size-3" strokeWidth={3} /> : null}</span>
        <span className={styles.rowCopy}><span className={styles.rowTitle}>Evangelism online</span>
          <span className={styles.rowDetail}>{onlineLine(value) ?? (writable ? `Where did you share the word online ${dayWord}?` : "Not answered")}</span></span>
        {writable ? <ChevronRightIcon className={styles.chev} aria-hidden="true" /> : null}
      </button>
    </div>
    {error ? <p role="alert" className={styles.error}>{error}</p> : null}
    {open ? <ReportSheet title="Evangelism online" subtitle={`Where did you share the word online ${dayWord}?`} onClose={() => setOpen(false)}
      footer={close => <button type="button" className={sheetStyles.primary} onClick={() => save(close)}>{draft.length || value.length ? "Save" : "Done"}</button>}>
      {() => <div className="flex flex-wrap gap-2">{ONLINE_PLATFORMS.map(platform => {
        const on = draft.includes(platform.key);
        return <button key={platform.key} type="button" className={sheetStyles.chip} aria-pressed={on} onClick={() => toggle(platform.key)}>
          {on ? <CheckIcon className="size-3.5" strokeWidth={2.6} aria-hidden="true" /> : null}<span>{platform.label}</span>
        </button>;
      })}</div>}
    </ReportSheet> : null}
  </>;
}
