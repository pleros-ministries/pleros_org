"use client";

import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, LockIcon, MessageCircleQuestionIcon, PenSquareIcon } from "lucide-react";

import { Avatar } from "@/components/community/avatar";
import group from "@/components/community/discipleship/discipleship-group.module.css";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import { LeaderEpisodeQuestionList } from "@/components/sogp/discipleship-episode-questions";
import type { LeaderEpisodeQuestion } from "@/lib/db/queries/sogp-episode-questions";

type SampleGroup = { name: string; oldest: string; questions: LeaderEpisodeQuestion[] };

const ask = (id: number, askerName: string, episodeTitle: string, body: string, createdAt: string): LeaderEpisodeQuestion =>
  ({ id, askerEnrollmentId: id, askerName, episodeGuid: `sample-${id}`, episodeTitle, body, reply: null, createdAt });

const GROUPS: SampleGroup[] = [
  { name: "Campus fellowship", oldest: "Oldest asked Wednesday 23 December", questions: [
    ask(1, "Tolu Adebayo", "The purpose of God", "How do I explain this to a friend who has never been to church?", "2026-12-23T08:00:00Z"),
    ask(2, "Efe Daniels", "The new creation", "Does this mean my past no longer counts against me?", "2026-12-25T18:00:00Z"),
  ] },
  { name: "Online SOGP members", oldest: "Asked Thursday 24 December", questions: [
    ask(3, "Amaka Obi", "The local church", "What should I look for when I move to a new city?", "2026-12-24T09:00:00Z"),
  ] },
];

const CHATS = [
  { name: "Grace Eze", place: "Osun, Nigeria", text: "Thank you, that really helped", when: "2h", unread: 1 },
  { name: "Kunle Bello", place: "Lagos, Nigeria", text: "You: See you on Sunday", when: "1d", unread: 0 },
  { name: "Ruth Musa", place: "Abuja, Nigeria", text: "I finished the teaching this morning", when: "2d", unread: 0 },
  { name: "Dayo Ade", place: "Lagos, Nigeria", text: "You: Well done, keep going", when: "4d", unread: 0 },
];

const h1 = "m-0 font-[family-name:var(--font-dashboard-heading)] text-[21px] font-medium leading-[28px] tracking-[-0.02em] text-[var(--color-community-ink)]";
const muted = "text-[var(--color-community-muted)]";

export function InboxQuestionsMockup({ groups: count }: { groups: 0 | 1 | 2 }) {
  const waiting = GROUPS.slice(0, count);
  const total = waiting.reduce((sum, item) => sum + item.questions.length, 0);
  // One group opens straight to its questions; several open the list of groups first, as Questions waiting does.
  const [view, setView] = useState<"inbox" | "groups" | SampleGroup>("inbox");
  const open = () => setView(waiting.length === 1 ? waiting[0]! : "groups");

  if (view !== "inbox") {
    const list = view === "groups";
    return <main className="mx-auto grid w-full max-w-[640px] gap-3 px-4 pt-2 pb-10">
      <button type="button" onClick={() => setView(list || waiting.length === 1 ? "inbox" : "groups")} className="inline-flex h-9 items-center gap-1 justify-self-start text-[13px] font-medium text-[var(--color-community-blue)]">
        <ChevronLeftIcon className="size-4" />{list || waiting.length === 1 ? "Messages" : "Questions waiting"}
      </button>
      <h1 className={h1}>{list ? "Questions waiting" : view.name}</h1>
      {list ? <ul className={rows.list} style={{ marginTop: 0 }}>{waiting.map(item => <li key={item.name} className={rows.row}>
        <button type="button" onClick={() => setView(item)} className={`${rows.main} w-full border-0 bg-transparent`}>
          <span className={rows.words}><b>{item.name}</b><span>{item.questions.length} to answer · {item.oldest}</span></span>
          <ChevronRightIcon className="size-4 shrink-0 text-[var(--color-community-muted)]" />
        </button>
      </li>)}</ul> : <>
        <div className={group.sectionTitle}><h2>Questions about teachings</h2></div>
        <LeaderEpisodeQuestionList questions={view.questions} preview />
      </>}
    </main>;
  }

  return <main className="mx-auto grid w-full max-w-[640px] gap-3 px-4 pt-3 pb-10">
    <div className="flex items-center justify-between gap-3">
      <h1 className={h1}>Messages</h1>
      <span className="inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-[var(--color-community-blue)] px-3 text-[13px] font-medium text-white"><PenSquareIcon className="size-4" strokeWidth={1.9} />New message</span>
    </div>

    {total ? <div className={rows.row}>
      <div className={rows.main}>
        <span className={rows.tile} style={{ background: "#e1f1ff", color: "#1877c9" }} aria-hidden="true"><MessageCircleQuestionIcon strokeWidth={2} /></span>
        <button type="button" onClick={open} className={rows.words}>
          <b>Questions from your members</b>
          <span className={rows.lineWithChip}><em className={rows.chip}><i aria-hidden="true" />{total} to answer</em>{waiting.length === 1 ? waiting[0]!.name : `${waiting.length} groups`}</span>
        </button>
        <button type="button" onClick={open} className={rows.control} data-kind="go" aria-label="Open the questions waiting for you"><i><ChevronRightIcon strokeWidth={2.4} /></i></button>
      </div>
    </div> : null}

    <section className="overflow-hidden rounded-[10px] border border-[var(--dashboard-panel-edge,#e2e5ea)] bg-white">
      <ul className="m-0 list-none divide-y divide-[var(--color-line,#e7e9ec)] p-0">{CHATS.map(chat => <li key={chat.name} className="flex items-center gap-3 px-4 py-3">
        <Avatar name={chat.name} size={36} />
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[13.5px] font-medium leading-[18px] text-[var(--color-community-ink)]">{chat.name}<span className={`font-normal ${muted}`}> · {chat.place}</span></span>
            <span className={`shrink-0 text-[11.5px] ${muted}`}>{chat.when}</span>
          </span>
          <span className="flex items-center justify-between gap-2">
            <span className={`truncate text-[12.5px] leading-[17px] ${chat.unread ? "font-medium text-[var(--color-community-ink)]" : muted}`}>{chat.text}</span>
            {chat.unread ? <span aria-label={`${chat.unread} unread`} className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-community-blue)] px-1.5 text-[11px] font-medium text-white">{chat.unread}</span> : null}
          </span>
        </span>
      </li>)}</ul>
    </section>
    <p className={`m-0 flex items-center gap-1.5 px-1 text-[12px] leading-[16px] ${muted}`}><LockIcon className="size-3.5 shrink-0" strokeWidth={1.9} />Private by design: only eligible community contacts can be found or messaged.</p>
  </main>;
}
