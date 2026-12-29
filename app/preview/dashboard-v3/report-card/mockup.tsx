"use client";

import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, ScrollTextIcon } from "lucide-react";
import { useState } from "react";

import { ReportSheet, Segmented } from "@/components/community/report/report-sheet";
import home from "@/components/dashboard/v3/home-tasks.module.css";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import { Control } from "@/components/dashboard/v3/row-control";
import m from "./mockup.module.css";

// Sample week only.
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const WEEK = "21 to 27 December";
type Family = "devotion" | "ministry" | "meetings";
const TABLE: Array<{ family: Family; label: string; total: string; days: number[] }> = [
  { family: "devotion", label: "Prayer Watch", total: "14 kept", days: [1, 1, 1, 0, 1, 1, 1] },
  { family: "devotion", label: "Bible reading", total: "18 ch.", days: [1, 1, 1, 0, 1, 1, 1] },
  { family: "devotion", label: "Teaching", total: "5 heard", days: [1, 1, 0, 0, 1, 1, 1] },
  { family: "ministry", label: "Online ministry", total: "4 days", days: [1, 0, 1, 0, 1, 0, 1] },
  { family: "ministry", label: "Evangelism", total: "9 people", days: [0, 1, 0, 0, 0, 1, 0] },
  { family: "ministry", label: "Discipleship", total: "7 people", days: [1, 0, 1, 0, 1, 1, 0] },
  { family: "meetings", label: "Meetings", total: "3", days: [0, 0, 1, 0, 1, 0, 1] },
];
const REPORTED = [1, 1, 1, 0, 1, 1, 1];
const NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function Face({ small }: { small?: boolean }) {
  return <section className={m.face} data-small={small ? "" : undefined}>
    <p>{WEEK}</p>
    <h2>6 of 7 days reported</h2>
    <div className={m.days} role="img" aria-label="Every day reported except Thursday">{DAYS.map((day, index) => <span key={index}><i data-done={REPORTED[index] ? "" : undefined}>{REPORTED[index] ? <CheckIcon strokeWidth={3} /> : null}</i><small>{day}</small></span>)}</div>
  </section>;
}

export function ReportCardMockup() {
  const [colour, setColour] = useState<"apricot" | "plum">("apricot");
  const [screen, setScreen] = useState<"home" | "card">("home");
  const [popup, setPopup] = useState(true);
  return <div className={m.page} data-colour={colour}>
    <div className={m.bar}><p className={m.note}>Preview · sample data · nothing saved</p>
      <Segmented label="Colour" options={[{ key: "apricot", label: "Apricot" }, { key: "plum", label: "Plum" }]} value={colour} onChange={setColour} /></div>
    {screen === "home" ? <>
      <div className={home.hero} style={{ marginTop: 0, borderRadius: 24 }}><h1 className={home.title}>Welcome, Kemi<span>It’s another day in God’s purpose</span></h1>
        <p className={rows.lead}>You have these tasks to complete today · 0 of 8 done</p></div>
      <ul className={rows.list} style={{ marginTop: 2 }}><li className={`${rows.row} ${m.homeRow}`}><div className={rows.main}>
        <span className={rows.tile}><ScrollTextIcon aria-hidden="true" /></span>
        <button type="button" className={rows.words} onClick={() => setScreen("card")}><b>Your report card is ready</b><span>{WEEK}</span></button>
        <Control kind="go" label="Open your report card" onClick={() => setScreen("card")} />
      </div></li>
      {["Prayer Watch", "Bible reading"].map((title, index) => <li key={title} className={rows.row}><div className={rows.main}><span className={rows.number} style={{ background: "#e3eaff", color: "#2f5be0" }}>{index + 1}</span><span className={rows.words}><b>{title}</b><span>{index ? "1 Kings 9 to 11" : "0 of 3 watches kept"}</span></span><Control kind={index ? "check" : "more"} label={title} /></div></li>)}</ul>
      <button type="button" className={m.again} onClick={() => setPopup(true)}>Show the pop-up again</button>
      {popup ? <ReportSheet title="Your week is in" onClose={() => setPopup(false)} footer={() => <button type="button" className={m.open} onClick={() => { setPopup(false); setScreen("card"); }}>See your report card</button>}>{() => <div className={m.page} data-colour={colour}><Face small /></div>}</ReportSheet> : null}
    </> : <>
      <button type="button" className={m.back} onClick={() => setScreen("home")}><ChevronLeftIcon aria-hidden="true" />Home</button>
      <h1 className={m.title}>Your week’s report card</h1>
      <div className={m.card}>
        <Face />
        <table className={m.table}><caption className="sr-only">What you did each day, {WEEK}</caption>
          <thead><tr><th scope="col"><span className="sr-only">Activity</span></th>{DAYS.map((day, index) => <th key={index} scope="col" aria-label={NAMES[index]}>{day}</th>)}<th scope="col">Week</th></tr></thead>
          <tbody>{TABLE.map((row, index) => <tr key={row.label} data-family={row.family} data-first={index && TABLE[index - 1]!.family !== row.family ? "" : undefined}><th scope="row">{row.label}</th>
            {row.days.map((done, day) => <td key={day}><i data-done={done ? "" : undefined} /><span className="sr-only">{done ? "Yes" : "No"}</span></td>)}<td>{row.total}</td></tr>)}</tbody></table>
        <footer className={m.foot}><span className={m.stamp}><b>Seen</b><small>5 of 6</small></span><span>Tunde Bakare has seen 5 of your 6 reports</span></footer>
      </div>
      <button type="button" className={m.past}>The week before · 14 to 20 December<ChevronRightIcon aria-hidden="true" /></button>
    </>}
  </div>;
}
