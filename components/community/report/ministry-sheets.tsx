"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { CheckIcon, PlusIcon, XIcon } from "lucide-react";

import { createPrivateContactAction, saveUnifiedMinistryAction } from "@/app/(site)/dashboard/community/_actions/reporting-v3-actions";
import { MINISTRY_NOTE_MAX } from "@/lib/community/ministry-report";
import { CONTACT_NAME_MAX, CONTACT_PHONE_MAX, CONTACTS_PER_DAY_MAX } from "@/lib/community/outreach-contacts";
import { DISCIPLESHIP_ACTIONS, type DiscipleshipAction, type MinistryEdit } from "@/lib/community/report-popups";
import type { MinistryContact } from "@/lib/community/reporting-v3";
import { composeMinistryNote, exactSavedName, matchSavedNames, planRows } from "@/lib/community/simple-ministry";

import { ReportSheet, sheetStyles as styles } from "./report-sheet";
import own from "./ministry-sheets.module.css";

/**
 * Evangelism and discipleship (Pastor, 6 December 2026: "remove the psychological
 * barriers"). Each row is a name and one other box: a phone number for evangelism,
 * what you did for discipleship. Typing a name offers the people already saved.
 */

/** The five discipleship actions shown; the rest stay valid for older reports. */
const SHOWN_ACTIONS: readonly DiscipleshipAction[] = ["checked_in", "taught", "prayed", "visited"];
const actionLabel = (key: DiscipleshipAction) => DISCIPLESHIP_ACTIONS.find(row => row.key === key)?.label ?? key;

type Row = { id: string; name: string; phone: string; savedKey?: string; requestKey: string; did: DiscipleshipAction[]; comment: string; commentOpen: boolean };
const newRow = (did: DiscipleshipAction[] = ["checked_in"]): Row => ({ id: crypto.randomUUID(), name: "", phone: "", requestKey: crypto.randomUUID(), did, comment: "", commentOpen: false });
/** The saved report's own people join the choices, in case they fall outside the loaded list. */
const withSaved = (contacts: MinistryContact[], saved: MinistryContact[] = []) =>
  [...contacts, ...saved.filter(row => !contacts.some(contact => contact.key === row.key))];

/** A name box that offers the people you've reported before as you type. */
function NameBox({ value, contacts, taken, label, onChange, onPick }: {
  value: string; contacts: MinistryContact[]; taken: string[]; label: string;
  onChange: (value: string) => void; onPick: (contact: MinistryContact) => void;
}) {
  const [focused, setFocused] = useState(false);
  const matches = focused ? matchSavedNames(contacts, value, taken).filter(row => row.name.trim().toLowerCase() !== value.trim().toLowerCase()) : [];
  // A list opening past the sheet's edge scrolls just enough to show it all.
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { if (matches.length) list.current?.scrollIntoView?.({ block: "nearest" }); }, [matches.length]);
  return <div className={own.nameWrap}>
    <input className={styles.input} value={value} placeholder="Name" aria-label={label} autoComplete="off" maxLength={CONTACT_NAME_MAX}
      onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 150)} onChange={event => onChange(event.target.value)} />
    {matches.length ? <div ref={list} className={own.suggest}>
      {matches.map(row => <button key={row.key} type="button" onMouseDown={event => event.preventDefault()} onClick={() => { onPick(row); setFocused(false); }}>
        {/* Anyone you've reported before is offered (each name is kept when a report saves), so no
            "Saved contact" label: it read as if only people you'd saved yourself appear (user, 10 December 2026). */}
        <span>{row.name}</span>{row.phone ? <span>{row.phone}</span> : null}
      </button>)}
    </div> : null}
  </div>;
}

/** Rows, saved people and the save itself, shared by both sheets. */
function usePeopleRows(initialContacts: MinistryContact[], edit: MinistryEdit | undefined, startRows: () => Row[], onPreviewSave?: PreviewSave, onReport?: MinistryReport) {
  const router = useRouter();
  const [contacts, setContacts] = useState(() => withSaved(initialContacts, edit?.contacts));
  // The sheet opens at once; saved people that arrive afterwards join the suggestions
  // (adjusted while rendering, not in an effect, so there's no extra pass).
  const [seenContacts, setSeenContacts] = useState(initialContacts);
  if (seenContacts !== initialContacts) {
    setSeenContacts(initialContacts);
    setContacts(current => {
      const known = new Set(current.map(contact => contact.key));
      const fresh = initialContacts.filter(contact => !known.has(contact.key));
      return fresh.length ? [...current, ...fresh] : current;
    });
  }
  const [rows, setRows] = useState<Row[]>(startRows);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const requestKey = useRef<string | null>(null);
  const taken = rows.flatMap(row => row.savedKey ? [row.savedKey] : []);
  const update = (id: string, patch: Partial<Row>) => setRows(list => list.map(row => row.id === id ? { ...row, ...patch } : row));
  /** Typing keeps the row linked only while the name is still a saved person's. */
  const typeName = (row: Row, name: string) => {
    const match = exactSavedName(contacts, name, taken.filter(key => key !== row.savedKey));
    update(row.id, { name, savedKey: match?.key, phone: match ? match.phone ?? "" : row.savedKey ? "" : row.phone });
  };
  const pick = (row: Row, contact: MinistryContact) => update(row.id, { name: contact.name, savedKey: contact.key, phone: contact.phone ?? "" });
  const addRow = (did?: DiscipleshipAction[]) => setRows(list => list.length >= CONTACTS_PER_DAY_MAX ? list : [...list, newRow(did)]);

  /** Saves new contacts first (each once, by its row's key), then the report. */
  function save(build: (keys: string[]) => Record<string, unknown> | string, done: () => void) {
    setError(null);
    start(async () => {
      try {
        const plans = planRows(rows);
        // Under /preview nothing reaches the server.
        if (onPreviewSave) {
          const payload = build(plans.map(plan => plan.kind === "saved" ? plan.key : `new:${plan.index}`));
          if (typeof payload === "string") { setError(payload); return; }
          onPreviewSave(payload); done(); return;
        }
        // Optimistic on Home (user, 9 December 2026): once the entries pass, the sheet closes and
        // the task shows as done; the save runs behind it and rolls back with a message.
        if (onReport) {
          const check = build(plans.map(plan => plan.kind === "saved" ? plan.key : `new:${plan.index}`));
          if (typeof check === "string") { setError(check); return; }
          onReport({ state: "saving" });
          done();
          const fail = (message: string) => onReport({ state: "failed", error: message });
          void (async () => {
            try {
              const keys: string[] = [];
              for (const plan of plans) {
                if (plan.kind === "saved") { keys.push(plan.key); continue; }
                const row = rows[plan.index];
                const result = await createPrivateContactAction({ name: plan.name, phone: plan.phone, requestKey: row.requestKey });
                if (!result.ok) { fail(`${plan.name}: ${result.error}`); return; }
                keys.push(result.value.key);
              }
              const payload = build(keys);
              if (typeof payload === "string") { fail(payload); return; }
              requestKey.current ??= crypto.randomUUID();
              const result = await saveUnifiedMinistryAction({ ...payload, requestKey: requestKey.current });
              if (!result.ok) { fail(result.error); return; }
              onReport({ state: "saved" });
              router.refresh();
            } catch { fail("Couldn’t save your report. Check your connection and try again."); }
          })();
          return;
        }
        const keys: string[] = [];
        for (const plan of plans) {
          if (plan.kind === "saved") keys.push(plan.key);
          else {
            const row = rows[plan.index];
            const result = await createPrivateContactAction({ name: plan.name, phone: plan.phone, requestKey: row.requestKey });
            if (!result.ok) { setError(`${plan.name}: ${result.error}`); return; }
            keys.push(result.value.key);
            setContacts(current => current.some(contact => contact.key === result.value.key) ? current : [...current, result.value]);
            update(row.id, { savedKey: result.value.key });
          }
        }
        const payload = build(keys);
        if (typeof payload === "string") { setError(payload); return; }
        requestKey.current ??= crypto.randomUUID();
        const result = await saveUnifiedMinistryAction({ ...payload, requestKey: requestKey.current });
        if (!result.ok) { setError(result.error); return; }
        router.refresh(); done();
      } catch { setError("Couldn’t save that. Your entries are still here. Check your connection and try again."); }
    });
  }
  return { contacts, rows, setRows, taken, update, typeName, pick, addRow, pending, error, setError, save };
}

/** Under /preview the sheet hands back what it would save, and nothing is sent. */
export type PreviewSave = (payload: Record<string, unknown>) => void;

/** How an optimistic save stands, for a page that shows the report at once. */
export type MinistryReport = (report: { state: "saving" | "saved" } | { state: "failed"; error: string }) => void;

/** Older reports carry people whose names weren't given; an edit keeps that count. */
const othersIn = (edit?: MinistryEdit) => edit ? Math.max(0, edit.peopleCount - edit.contacts.length) : 0;

function NoteField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <label className={styles.field}><span className={styles.label}>Note <em>Optional</em></span>
    <textarea className={styles.textarea} maxLength={MINISTRY_NOTE_MAX} value={value} onChange={event => onChange(event.target.value)} /></label>;
}

// ─── Evangelism: a name and a phone number ────────────────────────────────

export function EvangelismSheet({ dateKey, contacts: initialContacts, initial, onClose, onPreviewSave, onReport }: {
  dateKey: string; contacts: MinistryContact[];
  /** A saved evangelism report to edit, filled in. */
  initial?: MinistryEdit; onClose: () => void; onPreviewSave?: PreviewSave; onReport?: MinistryReport;
}) {
  const edit = initial?.kind === "outreach" ? initial : undefined;
  // Three rows to begin with (Pastor, 6 December 2026); empty rows are ignored.
  const people = usePeopleRows(initialContacts, edit, () => edit?.contacts.length
    ? edit.contacts.map(contact => ({ ...newRow([]), name: contact.name, phone: contact.phone ?? "", savedKey: contact.key }))
    : [newRow([]), newRow([]), newRow([])], onPreviewSave, onReport);
  const [crowd, setCrowd] = useState(() => othersIn(edit) ? String(othersIn(edit)) : "");
  const [crowdOpen, setCrowdOpen] = useState(othersIn(edit) > 0);
  const [note, setNote] = useState(edit?.note ?? "");

  const submit = (close: () => void) => people.save(keys => {
    const total = keys.length + (Number(crowd) || 0);
    if (!total) return "Add at least one name.";
    const common = { dateKey, activityId: edit?.activityId, kind: "outreach", peopleCount: total, contacts: keys, note: composeMinistryNote({ kept: note }) };
    // An older broadcast keeps where and how it was shared, and its numbers.
    if (edit?.style === "broadcast") {
      const offline = Math.min(edit.offlineCount, total);
      return { ...common, style: "broadcast", method: edit.method, context: edit.context, platform: edit.platform, platformOther: edit.platformOther, outcomes: edit.outcomes, onlineCount: String(total - offline), offlineCount: String(offline) };
    }
    // An older one-to-one keeps the saved, filled and healed ticks of the people still in it.
    const kept = new Set(keys);
    const contactOutcomes = Object.fromEntries(Object.entries(edit?.contactOutcomes ?? {}).filter(([key]) => kept.has(key)));
    return { ...common, style: "direct", method: edit?.style === "direct" ? edit.method : "In person", context: edit?.style === "direct" ? edit.context : "", contactOutcomes };
  }, close);

  return <ReportSheet title="Evangelism" steady subtitle="Who did you reach today?" onClose={onClose}
    footer={close => <button type="button" className={styles.primary} disabled={people.pending} onClick={() => submit(close)}>{people.pending ? "Saving…" : edit ? "Save changes" : "Save evangelism"}</button>}>
    {() => <>
      <div className={own.people}>
        {people.rows.map((row, index) => <div key={row.id} className={own.plain}>
          <div className={own.pair}>
            <NameBox value={row.name} contacts={people.contacts} taken={people.taken} label={`Name ${index + 1}`} onChange={name => people.typeName(row, name)} onPick={contact => people.pick(row, contact)} />
            <input className={styles.input} value={row.phone} inputMode="tel" maxLength={CONTACT_PHONE_MAX} placeholder="Phone · optional" aria-label={`Phone for name ${index + 1}, optional`} readOnly={Boolean(row.savedKey)} onChange={event => people.update(row.id, { phone: event.target.value })} />
          </div>
          {row.savedKey ? <span className={own.known}>In your contacts<button type="button" className={own.unlink} onClick={() => people.update(row.id, { name: "", phone: "", savedKey: undefined })} aria-label={`Clear ${row.name}`}><XIcon className="size-3.5" aria-hidden="true" /></button></span> : null}
        </div>)}
      </div>
      {people.rows.length < CONTACTS_PER_DAY_MAX ? <button type="button" className={own.add} onClick={() => people.addRow([])}><PlusIcon className="size-4" aria-hidden="true" />Add another person</button> : null}
      {/* In person only: sharing online is its own part, Online ministry (Pastor, 11 December 2026). */}
      {crowdOpen
        ? <label className={styles.field}><span className={styles.label}>About how many others heard it? <em>Optional</em></span>
          <input className={styles.input} inputMode="numeric" value={crowd} onChange={event => setCrowd(event.target.value.replace(/\D/g, "").slice(0, 6))} />
          <span className={styles.hint}>For a crowd or a gathering. A rough number is fine.</span></label>
        : <button type="button" className={styles.quiet} style={{ justifySelf: "start" }} onClick={() => setCrowdOpen(true)}>Shared with a crowd? Add a rough number</button>}
      {edit?.note ? <NoteField value={note} onChange={setNote} /> : null}
      {people.error ? <p role="alert" className={styles.error}>{people.error}</p> : null}
    </>}
  </ReportSheet>;
}

// ─── Discipleship: a name and what you did ────────────────────────────────

export function DiscipleshipSheet({ dateKey, contacts: initialContacts, initial, onClose, onPreviewSave, onReport }: {
  dateKey: string; contacts: MinistryContact[];
  /** A saved discipleship report to edit, filled in. */
  initial?: MinistryEdit; onClose: () => void; onPreviewSave?: PreviewSave; onReport?: MinistryReport;
}) {
  const edit = initial?.kind === "follow_up" ? initial : undefined;
  const people = usePeopleRows(initialContacts, edit, () => edit?.contacts.length
    ? edit.contacts.map(contact => ({ ...newRow(edit.actions), name: contact.name, savedKey: contact.key }))
    : [newRow(), newRow(), newRow()], onPreviewSave, onReport);
  const [note, setNote] = useState(edit?.note ?? "");
  const others = othersIn(edit);

  const submit = (close: () => void) => people.save(keys => {
    const named = people.rows.filter(row => row.name.trim());
    if (!named.length && !others) return "Add at least one name.";
    if (named.some(row => !row.did.length)) return "Tick what you did with each person.";
    // Ticks are kept for the report as a whole; anything else said about a person goes in the note.
    const actions = [...new Set([...named.flatMap(row => row.did), ...(named.length ? [] : edit?.actions ?? [])])];
    return {
      dateKey, activityId: edit?.activityId, kind: "follow_up", method: edit?.method || "In person", actions, context: edit?.context ?? "",
      peopleCount: keys.length + others, contacts: keys,
      note: composeMinistryNote({ kept: note, comments: named.map(row => ({ name: row.name.trim(), comment: row.comment })) }),
    };
  }, close);

  return <ReportSheet title="Discipleship" steady subtitle="Who did you disciple today?" onClose={onClose}
    footer={close => <button type="button" className={styles.primary} disabled={people.pending} onClick={() => submit(close)}>{people.pending ? "Saving…" : edit ? "Save changes" : "Save discipleship"}</button>}>
    {() => <>
      <div className={own.people}>
        {people.rows.map((row, index) => {
          const toggle = (key: DiscipleshipAction) => people.update(row.id, { did: row.did.includes(key) ? row.did.filter(item => item !== key) : [...row.did, key] });
          return <div key={row.id} className={row.name.trim() ? own.person : own.plain}>
            <NameBox value={row.name} contacts={people.contacts} taken={people.taken} label={`Person ${index + 1}`} onChange={name => people.typeName(row, name)} onPick={contact => people.pick(row, contact)} />
            {/* "What you did" opens once there's a name, so empty rows stay one box. */}
            {row.name.trim() ? <div className={own.reveal}>
              <span className={own.didLabel} id={`did-${row.id}`}>What you did</span>
              <div className={styles.chips} role="group" aria-labelledby={`did-${row.id}`}>
                {[...SHOWN_ACTIONS, ...row.did.filter(key => !SHOWN_ACTIONS.includes(key))].map(key => {
                  const on = row.did.includes(key);
                  return <button key={key} type="button" className={styles.chip} aria-pressed={on} onClick={() => toggle(key)}>{on ? <CheckIcon className="size-3.5" strokeWidth={2.6} aria-hidden="true" /> : null}{actionLabel(key)}</button>;
                })}
              </div>
              {row.commentOpen
                ? <textarea className={styles.textarea} rows={2} maxLength={200} placeholder="Comment · optional" aria-label={`Comment about ${row.name.trim()}, optional`} value={row.comment} onChange={event => people.update(row.id, { comment: event.target.value })} />
                : <button type="button" className={styles.quiet} style={{ justifySelf: "start" }} onClick={() => people.update(row.id, { commentOpen: true })}>Add a comment</button>}
            </div> : null}
          </div>;
        })}
      </div>
      {people.rows.length < CONTACTS_PER_DAY_MAX ? <button type="button" className={own.add} onClick={() => people.addRow()}><PlusIcon className="size-4" aria-hidden="true" />Add another person</button> : null}
      {others ? <p className={styles.hint}>This report also counts {others} {others === 1 ? "person" : "people"} without a name.</p> : null}
      {edit?.note ? <NoteField value={note} onChange={setNote} /> : null}
      {people.error ? <p role="alert" className={styles.error}>{people.error}</p> : null}
    </>}
  </ReportSheet>;
}
