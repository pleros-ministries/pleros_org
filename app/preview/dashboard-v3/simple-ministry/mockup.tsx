"use client";
import { useState } from "react";
import { CheckIcon, PlusIcon, UsersRoundIcon, MegaphoneIcon } from "lucide-react";

import { ReportSheet, sheetStyles as sheet } from "@/components/community/report/report-sheet";
import styles from "./mockup.module.css";

/** Sample saved contacts (no real member names). */
const SAVED = [
  { key: "c1", name: "Ada Okafor", phone: "0803 555 0142" },
  { key: "c2", name: "Tunde Bello", phone: "0812 555 0199" },
  { key: "c3", name: "Grace Eze", phone: "" },
  { key: "c4", name: "Samuel Adeleke", phone: "0705 555 0110" },
  { key: "c5", name: "Funmi Ojo", phone: "0909 555 0177" },
  { key: "c6", name: "Chinedu Obi", phone: "0816 555 0133" },
];
type Saved = (typeof SAVED)[number];

/** What you did with someone you disciple (Pastor, 6 December 2026: taught, engaged, checked up on). */
const DID = [
  { key: "checked_in", label: "Checked up on" },
  { key: "taught", label: "Taught" },
  { key: "prayed", label: "Prayed together" },
  { key: "visited", label: "Visited" },
] as const;
type Did = (typeof DID)[number]["key"];

/** Names only, never email or phone; every typed word matching a word start comes first. */
function findSaved(term: string, taken: string[]) {
  const words = term.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const scored = SAVED.filter(row => !taken.includes(row.key)).map(row => {
    const parts = row.name.toLowerCase().split(/\s+/);
    const full = words.every(word => parts.some(part => part.startsWith(word)));
    const loose = words.some(word => row.name.toLowerCase().includes(word));
    return { row, rank: full ? 0 : loose ? 1 : 2 };
  }).filter(item => item.rank < 2);
  return scored.sort((a, b) => a.rank - b.rank || a.row.name.localeCompare(b.row.name)).slice(0, 4).map(item => item.row);
}

/** A name box that offers the people you've saved as you type. */
function NameBox({ value, onChange, onPick, taken, label }: {
  value: string; onChange: (value: string) => void; onPick: (row: Saved) => void; taken: string[]; label: string;
}) {
  const [focused, setFocused] = useState(false);
  const matches = focused ? findSaved(value, taken).filter(row => row.name.toLowerCase() !== value.trim().toLowerCase()) : [];
  return <div className={styles.nameWrap}>
    <input className={sheet.input} value={value} placeholder="Name" aria-label={label} autoComplete="off"
      onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 120)} onChange={event => onChange(event.target.value)} />
    {matches.length ? <div className={styles.suggest} role="listbox" aria-label="Saved people">
      {matches.map(row => <button key={row.key} type="button" role="option" aria-selected="false" onMouseDown={event => event.preventDefault()} onClick={() => { onPick(row); setFocused(false); }}>
        <span>{row.name}</span><span>Saved contact</span>
      </button>)}
    </div> : null}
  </div>;
}

// ─── Evangelism: a name and a contact ─────────────────────────────────────

type Reached = { id: number; name: string; contact: string; savedKey?: string };
const blankReached = (id: number): Reached => ({ id, name: "", contact: "" });

function EvangelismSheet({ onClose, onSaved }: { onClose: () => void; onSaved: (summary: string) => void }) {
  // Three boxes to begin with (Pastor, 6 December 2026); empty rows are ignored.
  const [rows, setRows] = useState<Reached[]>(() => [1, 2, 3].map(blankReached));
  const [crowdOpen, setCrowdOpen] = useState(false);
  const [crowd, setCrowd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const update = (id: number, patch: Partial<Reached>) => setRows(list => list.map(row => row.id === id ? { ...row, ...patch } : row));
  const named = rows.filter(row => row.name.trim());
  const taken = rows.flatMap(row => row.savedKey ? [row.savedKey] : []);
  const total = named.length + (Number(crowd) || 0);

  return <ReportSheet title="Evangelism" subtitle="Who did you reach today?" onClose={onClose}
    footer={close => <button type="button" className={sheet.primary} onClick={() => {
      if (!total) { setError("Add at least one name."); return; }
      onSaved(`${total} ${total === 1 ? "person" : "people"} reached`); close();
    }}>Save evangelism</button>}>
    {() => <>
      <div className={styles.people}>
        {rows.map((row, index) => <div key={row.id} className={styles.plain}>
          <div className={styles.pair}>
            <NameBox value={row.name} taken={taken} label={`Name ${index + 1}`}
              onChange={name => update(row.id, { name, savedKey: undefined })}
              onPick={saved => update(row.id, { name: saved.name, contact: saved.phone, savedKey: saved.key })} />
            <input className={sheet.input} value={row.contact} inputMode="tel" placeholder="Phone · optional" aria-label={`Phone for name ${index + 1}, optional`} onChange={event => update(row.id, { contact: event.target.value })} />
          </div>
          {row.savedKey ? <span className={styles.known}>Already in your contacts</span> : null}
        </div>)}
      </div>
      <button type="button" className={styles.add} onClick={() => setRows(list => [...list, blankReached(Date.now())])}><PlusIcon className="size-4" aria-hidden="true" />Add another person</button>
      {crowdOpen
        ? <label className={sheet.field}><span className={sheet.label}>About how many others heard it? <em>Optional</em></span>
          <input className={sheet.input} inputMode="numeric" value={crowd} onChange={event => setCrowd(event.target.value.replace(/\D/g, ""))} />
          <span className={sheet.hint}>For a crowd, a post or a status. A rough number is fine.</span></label>
        : <button type="button" className={sheet.quiet} style={{ justifySelf: "start" }} onClick={() => setCrowdOpen(true)}>Shared with a crowd or online? Add a rough number</button>}
      <p className={sheet.hint}>No phone number? Just the name is fine.</p>
      {error ? <p role="alert" className={sheet.error}>{error}</p> : null}
    </>}
  </ReportSheet>;
}

// ─── Discipleship: a name and what you did ────────────────────────────────

type Discipled = { id: number; name: string; did: Did[]; comment: string; commentOpen: boolean; savedKey?: string };
const blankDiscipled = (id: number): Discipled => ({ id, name: "", did: ["checked_in"], comment: "", commentOpen: false });

function DiscipleshipSheet({ onClose, onSaved }: { onClose: () => void; onSaved: (summary: string) => void }) {
  const [rows, setRows] = useState<Discipled[]>(() => [1, 2, 3].map(blankDiscipled));
  const [error, setError] = useState<string | null>(null);
  const update = (id: number, patch: Partial<Discipled>) => setRows(list => list.map(row => row.id === id ? { ...row, ...patch } : row));
  const toggle = (row: Discipled, key: Did) => update(row.id, { did: row.did.includes(key) ? row.did.filter(item => item !== key) : [...row.did, key] });
  const named = rows.filter(row => row.name.trim());
  const taken = rows.flatMap(row => row.savedKey ? [row.savedKey] : []);

  return <ReportSheet title="Discipleship" subtitle="Who did you disciple today?" onClose={onClose}
    footer={close => <button type="button" className={sheet.primary} onClick={() => {
      if (!named.length) { setError("Add at least one name."); return; }
      if (named.some(row => !row.did.length)) { setError("Tick what you did with each person."); return; }
      onSaved(`${named.length} ${named.length === 1 ? "person" : "people"} discipled`); close();
    }}>Save discipleship</button>}>
    {() => <>
      <div className={styles.people}>
        {rows.map((row, index) => <div key={row.id} className={row.name.trim() ? styles.person : styles.plain}>
          <NameBox value={row.name} taken={taken} label={`Person ${index + 1}`}
            onChange={name => update(row.id, { name, savedKey: undefined })}
            onPick={saved => update(row.id, { name: saved.name, savedKey: saved.key })} />
          {row.name.trim() ? <div className={styles.reveal}>
          <span className={styles.didLabel} id={`did-${row.id}`}>What you did</span>
          <div className={sheet.chips} role="group" aria-labelledby={`did-${row.id}`}>
            {DID.map(item => {
              const on = row.did.includes(item.key);
              return <button key={item.key} type="button" className={sheet.chip} aria-pressed={on} onClick={() => toggle(row, item.key)}>{on ? <CheckIcon className="size-3.5" strokeWidth={2.6} aria-hidden="true" /> : null}{item.label}</button>;
            })}
          </div>
          {row.commentOpen
            ? <textarea className={sheet.textarea} rows={2} maxLength={500} placeholder="Comment · optional" aria-label={`Comment for person ${index + 1}, optional`} value={row.comment} onChange={event => update(row.id, { comment: event.target.value })} />
            : <button type="button" className={sheet.quiet} style={{ justifySelf: "start" }} onClick={() => update(row.id, { commentOpen: true })}>Add a comment</button>}
          </div> : null}
        </div>)}
      </div>
      <button type="button" className={styles.add} onClick={() => setRows(list => [...list, blankDiscipled(Date.now())])}><PlusIcon className="size-4" aria-hidden="true" />Add another person</button>
      {error ? <p role="alert" className={sheet.error}>{error}</p> : null}
    </>}
  </ReportSheet>;
}

// ─── The page ─────────────────────────────────────────────────────────────

export function SimpleMinistryMockup() {
  const [open, setOpen] = useState<"evangelism" | "discipleship" | null>(null);
  const [done, setDone] = useState<Record<string, string>>({});
  const rows = [
    { key: "evangelism", title: "Evangelism", empty: "A name and a phone number", icon: MegaphoneIcon },
    { key: "discipleship", title: "Discipleship", empty: "A name and what you did", icon: UsersRoundIcon },
  ] as const;

  return <section className={styles.page}>
    <header><h1>Ministry</h1><p className={styles.sub}>Today · the people you reached and discipled</p></header>
    <div className={styles.panel}>
      {rows.map(row => <div key={row.key} className={styles.entry}>
        <span className={styles.chipIcon} style={{ background: "#dcefe3", color: "#1f6b45" }} aria-hidden="true"><row.icon className="size-[18px]" /></span>
        <span className={styles.copy}><span className={styles.title}>{row.title}</span>
          <span className={`${styles.meta} ${done[row.key] ? styles.done : ""}`}>{done[row.key] ?? row.empty}</span></span>
        <button type="button" className={styles.button} onClick={() => setOpen(row.key)}>{done[row.key] ? "Edit" : "Report"}</button>
      </div>)}
    </div>
    <div className={styles.note}>
      What changed from today’s sheets:
      <ul>
        <li>Evangelism is a name and a phone number, and the phone is optional. Three rows to start, add more as you need.</li>
        <li>Discipleship is a name and what you did. “What you did” opens once you write a name, with “Checked up on” ticked, so a name alone is enough. A comment is optional.</li>
        <li>Typing a name offers the people you’ve already saved.</li>
        <li>Gone: Broadcast or one-to-one, how, where, platform, saved, filled and healed, and the others-you-didn’t-name counter. A crowd or post is one optional number.</li>
      </ul>
    </div>
    {open === "evangelism" ? <EvangelismSheet onClose={() => setOpen(null)} onSaved={summary => setDone(current => ({ ...current, evangelism: summary }))} /> : null}
    {open === "discipleship" ? <DiscipleshipSheet onClose={() => setOpen(null)} onSaved={summary => setDone(current => ({ ...current, discipleship: summary }))} /> : null}
  </section>;
}
