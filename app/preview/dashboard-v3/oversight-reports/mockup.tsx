"use client";

import { ChevronLeftIcon, ChevronRightIcon, SearchIcon, XIcon } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";

import m from "./mockup.module.css";

// Sample people only: no real member names in demo material.
// Reported means every part of the day is answered (user, 14 December 2026); a part-filled day stays Not reported.
type Person = { name: string; reported: boolean; at?: string; part?: string; slipping?: number };
const GROUPS: { name: string; people: Person[] }[] = [
  { name: "Campus fellowship", people: [
    { name: "Tolu Adebayo", reported: true, at: "8:42 pm" }, { name: "Kemi Okafor", reported: true, at: "9:05 pm" },
    { name: "Musa Ibrahim", reported: false, part: "Devotion in, Ministry not yet", slipping: 3 }, { name: "Grace Eze", reported: true, at: "7:58 pm" }, { name: "Chinedu Obi", reported: false },
    { name: "Funmi Lawal", reported: true, at: "9:20 pm" }, { name: "Ade Bello", reported: true, at: "8:15 pm" },
  ] },
  { name: "Thursday Bible study", people: [{ name: "Ifeoma Nwosu", reported: true, at: "9:01 pm" }, { name: "Sola Ajayi", reported: false, slipping: 4 }, { name: "Bisi Coker", reported: false }] },
  { name: "Yaba leaders", people: [{ name: "Ngozi Uche", reported: true, at: "8:30 pm" }, { name: "Femi Oyelaran", reported: true, at: "8:50 pm" }] },
  { name: "New believers", people: [{ name: "Halima Sule", reported: false, slipping: 3 }, { name: "Peter Okon", reported: false }, { name: "Joy Ekpo", reported: true, at: "9:12 pm" }, { name: "Dayo Ogun", reported: false }] },
];
// The last seven days, oldest first, as My reports' rings: how much of everyone reported.
const DAYS = [["Tue", 8, .9], ["Wed", 9, .8], ["Thu", 10, .85], ["Fri", 11, .6], ["Sat", 12, .7], ["Sun", 13, .4], ["Mon", 14, .56]] as const;
type Filter = "all" | "not" | "done";
const initials = (name: string) => name.split(" ").map(word => word[0]).join("").slice(0, 2);
const count = (people: Person[]) => people.filter(person => person.reported).length;
const ALL = GROUPS.flatMap(group => group.people.map(person => ({ ...person, group: group.name })));
const byStatus = (a: Person, b: Person) => Number(a.reported) - Number(b.reported) || (a.at ?? "").localeCompare(b.at ?? "");

function Days() {
  const [day, setDay] = useState(DAYS.length - 1);
  return <div className={m.rings} role="tablist" aria-label="Choose a day">
    {DAYS.map(([weekday, date, share], index) => <button key={date} type="button" role="tab" aria-selected={day === index} onClick={() => setDay(index)}
      aria-label={`${weekday} ${date}, ${Math.round(share * 100)}% reported`} data-today={index === DAYS.length - 1 ? "" : undefined}>
      <span>{weekday}</span><b style={{ "--share": share } as CSSProperties}><i>{date}</i></b>
    </button>)}
  </div>;
}

function Search({ placeholder }: { placeholder: string }) {
  return <label className={m.search}><SearchIcon aria-hidden="true" /><input type="search" placeholder={placeholder} aria-label={placeholder} /></label>;
}

function Waiting({ left, total }: { left: number; total: number }) {
  return <span className={m.line}>{left ? <span className={m.chip}><i />{left} yet to report</span> : <span className={m.allIn}><i />All {total} reported</span>}</span>;
}

function Status({ person }: { person: Person }) {
  return person.reported
    ? <span className={m.status} data-done=""><i />Reported · {person.at}</span>
    : <span className={m.status}><i />Not reported</span>;
}

function PersonRow({ person, meta, onOpen, plain }: { person: Person; meta?: ReactNode; onOpen?: () => void; plain?: boolean }) {
  return <li><button type="button" className={m.row} onClick={onOpen}>
    <span className={m.avatar} aria-hidden="true">{initials(person.name)}</span>
    <span className={m.words}><b>{person.name}</b>{plain ? null : <Status person={person} />}{meta ? <small>{meta}</small> : null}</span>
    <ChevronRightIcon className={m.go} aria-hidden="true" />
  </button></li>;
}

function Screen({ step, title, children, sheet }: { step: string; title: string; children: ReactNode; sheet?: ReactNode }) {
  return <section className={m.screen}><p className={m.step}>{step}</p><p className={m.stepTitle}>{title}</p>
    <div className={m.phone} data-sheet={sheet ? "" : undefined}>{children}{sheet}</div></section>;
}

export function OversightReportsMockup() {
  const [filter, setFilter] = useState<Filter>("all");
  const group = GROUPS[0];
  const reported = count(ALL);
  const notYet = ALL.filter(person => !person.reported);
  const slipping = ALL.filter(person => person.slipping);
  const tolu = group.people[0];
  return <div>
    <p className={m.flag}>Preview · sample data · nothing saved</p>
    <h1 className={m.h1}>Oversight, reports first</h1>
    <p className={m.sub}>From the Pastor’s voice note, 14 December 2026, with five changes from Luma, Partiful, Meetup, Jira and Deel</p>

    <Screen step="1" title="Oversight opens on Reports">
      <div className={m.head}><h2>Oversight</h2><p>Ibadan · 4 groups you lead · {ALL.length} people</p></div>
      <nav className={m.tabs} aria-label="Oversight"><a aria-current="page">Reports</a><a>Structure</a><a>Updates</a></nav>
      <Days />
      <div className={m.strip}>
        <button type="button"><b>{reported}</b><span>Reported</span></button>
        <button type="button" data-picked=""><b data-need="">{notYet.length}</b><span>Not yet ›</span></button>
        <button type="button"><b>{ALL.length}</b><span>People</span></button>
      </div>
      <button type="button" className={m.callout}><span className={m.chip}><i />{slipping.length} people</span><span>no report for 3 days or more</span><ChevronRightIcon aria-hidden="true" /></button>
      <div className={m.sectionTitle}><h3>Groups you lead</h3></div>
      <ul className={m.panel}>
        {[...GROUPS].sort((a, b) => (b.people.length - count(b.people)) - (a.people.length - count(a.people))).map(item => <li key={item.name}><button type="button" className={m.row}>
          <span className={m.words}><b>{item.name}</b><Waiting left={item.people.length - count(item.people)} total={item.people.length} /></span>
          <ChevronRightIcon className={m.go} aria-hidden="true" />
        </button></li>)}
      </ul>
    </Screen>

    <Screen step="2" title="Tap “Not yet”: everyone still to report, across your groups">
      <a className={m.back} href="#"><ChevronLeftIcon aria-hidden="true" />Oversight</a>
      <div className={m.head}><h2>Not yet reported</h2><p>Today · {notYet.length} of {ALL.length} people</p></div>
      <Search placeholder="Find someone by name" />
      <ul className={m.panel}>{notYet.map(person => <PersonRow key={person.name} person={person} plain meta={<>{person.group}{person.slipping ? <em className={m.slip}> · {person.slipping} days missed</em> : null}</>} />)}</ul>
    </Screen>

    <Screen step="3" title="Tap a group: search, filter, everyone’s status">
      <a className={m.back} href="#"><ChevronLeftIcon aria-hidden="true" />Oversight</a>
      <div className={m.head}><h2>{group.name}</h2><p>You lead this group · {group.people.length} members</p></div>
      <Days />
      <Search placeholder="Find someone by name" />
      <div className={m.filter} role="tablist" aria-label="Show">
        {([["all", "All", group.people.length], ["not", "Not reported", group.people.length - count(group.people)], ["done", "Reported", count(group.people)]] as const).map(([key, label, n]) =>
          <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)}>{label}<small>{n}</small></button>)}
      </div>
      <ul className={m.panel}>
        {group.people.filter(item => filter === "all" || (filter === "done") === item.reported).sort(byStatus).map(item => <PersonRow key={item.name} person={item} />)}
      </ul>
      <div className={m.sectionTitle}><h3>Groups your members lead</h3></div>
      <ul className={m.panel}>
        <li><button type="button" className={m.row}><span className={m.words}><b>Tolu’s discipleship group</b><Waiting left={1} total={5} /></span><ChevronRightIcon className={m.go} aria-hidden="true" /></button></li>
        <li><button type="button" className={m.row}><span className={m.words}><b>Unilag outreach team</b><Waiting left={0} total={4} /></span><ChevronRightIcon className={m.go} aria-hidden="true" /></button></li>
      </ul>
    </Screen>

    <Screen step="4" title="Tap a person: their day opens over the list" sheet={<div className={m.sheet} role="dialog" aria-label={tolu.name}>
      <span className={m.grip} aria-hidden="true" />
      <div className={m.sheetHead}><div><h2>{tolu.name}</h2><p>Reported today at {tolu.at}</p></div><button type="button" aria-label="Close"><XIcon /></button></div>
      <ul className={m.facts}>
        <li><b>Prayer Watch</b><span>Morning, Afternoon and Evening</span></li>
        <li><b>Bible reading</b><span>Romans 5 to 6</span></li>
        <li><b>Hearing the word</b><span>Listened, and did the assessment</span></li>
        <li><b>Online ministry</b><span>Shared on WhatsApp</span></li>
        <li><b>Evangelism</b><span>3 people reached · 1 saved</span></li>
        <li><b>Discipleship</b><span>No · Failed to engage in discipleship</span></li>
        <li><b>Meetings</b><span>Teaching meeting · attended</span></li>
      </ul>
      <div className={m.weekRow}><span>Last 7 days</span><div className={m.week}>{["T", "W", "T", "F", "S", "S", "M"].map((letter, index) => <i key={index} data-state={index === 6 ? "today" : index === 2 ? "missed" : "done"}>{letter}</i>)}</div></div>
      <button type="button" className={m.weekly}>Write this week’s comment</button>
    </div>}>
      <div className={m.head}><h2>{group.name}</h2><p>You lead this group · {group.people.length} members</p></div>
      <ul className={m.panel}>{group.people.slice().sort(byStatus).slice(0, 5).map(item => <PersonRow key={item.name} person={item} />)}</ul>
    </Screen>

    <Screen step="5" title="Someone part-way through: still Not reported, with what’s left on their own day">
      <div className={m.head}><h2>Musa Ibrahim</h2><p>Not reported today</p></div>
      <ul className={m.facts} data-panel="">
        <li><b>Devotion</b><span>Prayer Watch, Bible reading and the teaching</span></li>
        <li data-left=""><b>Ministry</b><span>Not answered yet</span></li>
        <li data-left=""><b>Meetings</b><span>Not answered yet</span></li>
      </ul>
    </Screen>

    <ul className={m.points}>
      <li>The counts can be tapped: “Not yet” lists everyone still to report across your groups, with their group under their name.</li>
      <li>One quiet line names the pattern: people with no report for 3 days or more.</li>
      <li>The day strip is My reports’ rings, filling with how much of everyone reported, so a weak day shows before you tap it.</li>
      <li>Search by name above every list of people; names only.</li>
      <li>A person opens in a sheet over the list, so going through several never loses your place. The weekly comment lives there.</li>
      <li>Reported means every part is answered. Part-way is still Not reported in lists; what’s left shows only on their own day.</li>
    </ul>
  </div>;
}
