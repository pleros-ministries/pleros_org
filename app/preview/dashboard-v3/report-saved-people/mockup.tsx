"use client";

import { useState, type ReactNode } from "react";

import { ReportRow, Control, QuietAction, GroupPill } from "@/components/community/report/daily-report-sections/report-row";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import m from "./mockup.module.css";

// Sample people only: no real member names in demo material.
type Person = { name: string; what: string };

function People({ people, onEdit }: { people: Person[]; onEdit?: string }) {
  return <div className={m.report}>
    <ul className={m.people}>
      {people.map(person => <li key={person.name}>
        <span className={m.initials} aria-hidden="true">{person.name.split(" ").map(word => word[0]).join("")}</span>
        <span className={m.who}><b>{person.name}</b>{person.what ? <span>{person.what}</span> : null}</span>
      </li>)}
    </ul>
    <div className={m.actions}><button type="button">{onEdit ?? "Edit"}</button><button type="button" data-quiet="">Remove</button></div>
  </div>;
}

function OldCard({ title, numbers }: { title: string; numbers: string }) {
  return <div className={m.oldCard}><p><span className={m.oldIcon} aria-hidden="true">◎</span>{title}</p><p>{numbers}</p><p className={m.oldLinks}><u>Edit</u><u data-red="">Remove</u></p></div>;
}

/** A saved part folded shut: the count on the row, a chevron to open the names (as Online ministry folds). */
function FoldRow({ number, title, line, open: startOpen = false, children }: { number: number; title: string; line: string; open?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(startOpen);
  return <ReportRow number={number} family="ministry" title={title} line={line} done onOpen={() => setOpen(!open)} unfolded={open}
    control={<Control kind="more" label={open ? `Hide who you saved for ${title}` : `Show who you saved for ${title}`} expanded={open} onClick={() => setOpen(!open)} />}
    extra={<QuietAction onClick={() => {}}>Add another</QuietAction>}
    subs={<li className={m.sub}>{children}</li>} />;
}

export function SavedPeopleMockup() {
  return <div>
    <p className={m.flag}>Preview · sample data · nothing saved</p>
    <h1 className={m.h1}>Saved people under a report row</h1>
    <p className={m.sub}>Discipleship and Evangelism once something is saved, in My reports</p>

    <h2 className={m.h2}>Now</h2>
    <ul className={rows.list}>
      <ReportRow number={7} family="ministry" title="Discipleship" line="0 people" done control={<Control kind="done" label="Reported" />} extra={<QuietAction onClick={() => {}}>Add another</QuietAction>}>
        <OldCard title="Discipleship" numbers="0 follow-ups" />
      </ReportRow>
    </ul>
    <p className={m.note}>The two names saved with it don’t show, the counts read 0, and the card repeats the row’s title in a box of its own.</p>

    <h2 className={m.h2}>Proposed: folded until you tap</h2>
    <ul className={rows.list}>
      <GroupPill family="ministry" label="Ministry" note="3 of 4" />
      <FoldRow number={6} title="Evangelism" line="3 people reached · 1 saved">
        <People people={[{ name: "Tunde Bakare", what: "Saved" }, { name: "Grace Eze", what: "" }, { name: "Musa Ibrahim", what: "" }]} />
      </FoldRow>
      <FoldRow number={7} title="Discipleship" line="2 people followed up">
        <People people={[{ name: "Tolu Adebayo", what: "Prayed together · Bible study" }, { name: "Kemi Okafor", what: "Checked up on" }]} />
      </FoldRow>
      <ReportRow number={8} family="ministry" title="Meetings" line="There was no meeting today" done control={<Control kind="done" label="Reported" />} />
    </ul>

    <h2 className={m.h2}>Discipleship opened</h2>
    <ul className={rows.list}>
      <FoldRow number={7} title="Discipleship" line="3 people followed up" open>
        <People people={[{ name: "Tolu Adebayo", what: "Prayed together" }, { name: "Kemi Okafor", what: "Checked up on" }]} />
        <People people={[{ name: "Ifeoma Nwosu", what: "Visited · Taught" }]} />
      </FoldRow>
    </ul>

    <ul className={m.points}>
      <li>The row’s line counts the names you saved: “2 people followed up”, “3 people reached · 1 saved”.</li>
      <li>The names stay folded: the chevron, or tapping the words, opens them. Under it, each person by full name with what you did, or Saved, Filled or Healed for evangelism.</li>
      <li>Edit and Remove are quiet words under the names, not underlined, and only once per report.</li>
      <li>Two reports on one day sit one under the other, each with its own Edit and Remove.</li>
      <li>No inner box, no icon, no second “Discipleship”.</li>
    </ul>
  </div>;
}
