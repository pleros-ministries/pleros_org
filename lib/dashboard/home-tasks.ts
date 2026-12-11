/**
 * You Home as the day's tasks in God's purpose (Pastor, 11 December 2026): each task in its own
 * box under its family (Devotion, Learning, Ministry, Fellowship), ticked in place where it can be,
 * finished ones folding into Done. No numbers and no circles (user, 11 December 2026).
 * Pure, so the page, the preview and the tests share it.
 */
import { onlineLine } from "@/lib/community/online-ministry";
import type { HomeLearningCard, HomeMonth, HomeReport, HomeToday } from "./home";

export type HomeFamily = "devotion" | "learning" | "ministry" | "fellowship";
export type HomeTaskKey = "prayer" | "bible" | "teaching" | "assessment" | "share" | "online" | "evangelism" | "discipleship" | "meetings" | "assignment";
/** How a task is done: on a page, in a sheet, or ticked right in its box. */
export type HomeTaskAction =
  | { kind: "link"; href: string; label: string }
  | { kind: "sheet"; sheet: "prayer" | "bible" | "online" | "evangelism" | "discipleship" | "meetings" | "share"; label: string };
export type HomeTask = {
  key: HomeTaskKey;
  /** null for Natural assignment, which sits apart under "If you’d like". */
  family: HomeFamily | null;
  title: string;
  detail: string;
  done: boolean;
  /** Counts towards the day: everything but sharing and the assignment. */
  counted: boolean;
  action: HomeTaskAction;
  /** Prayer Watch: the watches kept today, ticked in place when Home has today's data. */
  watches?: string[];
  /** Bible reading: today's planned reading, logged with one tap. */
  reading?: string;
  /** Online ministry: the places shared today, ticked in place. */
  platforms?: string[];
};

export type HomeTasksInput = {
  day: string;
  card?: HomeLearningCard;
  today?: HomeToday | null;
  month?: HomeMonth | null;
  /** Today's report parts, for people who report; null when they don't or it can't be read. */
  reports?: HomeReport[] | null;
  /** Where the word was shared online today; null when it can't be read. */
  online?: string[] | null;
  /** Today's evangelism and discipleship entries, counted apart. */
  ministry?: { evangelism: number; discipleship: number } | null;
  /** Today's natural assignment, for people who report. */
  assignment?: { goals: number } | null;
  /** Lagos minutes since midnight, for the next Prayer Watch. */
  minutesNow: number;
};

export const FAMILIES: { key: HomeFamily; label: string }[] = [
  { key: "devotion", label: "Devotion" }, { key: "learning", label: "Learning" },
  { key: "ministry", label: "Ministry" }, { key: "fellowship", label: "Fellowship" },
];

const WATCHES = [{ at: 5 * 60 + 30, label: "5:30 am" }, { at: 12 * 60 + 30, label: "12:30 pm" }, { at: 20 * 60 + 30, label: "8:30 pm" }];
const reportDone = (row: HomeReport | undefined) => row?.status === "Reported" || row?.status === "Nil declared";
const people = (count: number, verb: string) => `${count} ${count === 1 ? "person" : "people"} ${verb}`;

export function homeTasks({ day, card, today, month, reports, ministry, online, assignment, minutesNow }: HomeTasksInput): HomeTask[] {
  const tasks: HomeTask[] = [];
  const myReports = `/dashboard/community/report?day=${encodeURIComponent(day)}`;

  // Devotion. Prayer Watch and Bible reading need somewhere to report them: Home's month, or My reports.
  if (month || reports) {
    const devotion = month?.devotion?.[day];
    const todayDay = month?.days[day];
    const kept = devotion?.prayerWatch ?? [];
    const watches = devotion ? kept.length : todayDay?.prayer ?? 0;
    const prayed = watches > 0 || Boolean(today?.prayerWatch.complete);
    const next = WATCHES.find(watch => watch.at > minutesNow);
    tasks.push({ key: "prayer", family: "devotion", title: "Prayer Watch", done: prayed, counted: true,
      detail: prayed ? `${watches || 1} of 3 watches kept` : devotion ? "Tap each watch you kept" : next ? `Next watch at ${next.label}` : "Report any watch you kept today",
      // Ticked in place when today's data came with Home (Pastor, 11 December 2026); otherwise My reports.
      ...(devotion ? { watches: kept } : {}),
      action: devotion ? { kind: "sheet", sheet: "prayer", label: "Another time" } : { kind: "link", href: myReports, label: prayed ? "Edit" : "I’ve prayed" } });

    const read = Boolean(todayDay?.bible || devotion?.bibleDay.logged);
    const reading = devotion?.bibleDay.plan ? devotion.bibleDay.reading : null;
    tasks.push({ key: "bible", family: "devotion", title: "Bible reading", done: read, counted: true,
      detail: read ? (devotion?.bibleDay.logged ? `Read, now at ${devotion.bibleDay.logged.book} ${devotion.bibleDay.logged.chapter}` : "Read today") : reading ? `${reading.label}${reading.chapters > 1 ? ` · ${reading.chapters} chapters` : ""}` : "Log what you read today",
      ...(reading && !read ? { reading: reading.label } : {}),
      action: devotion ? { kind: "sheet", sheet: "bible", label: read ? "Edit" : reading ? "I read something else" : "Log it" } : { kind: "link", href: myReports, label: read ? "Edit" : "I’ve read it" } });
  }

  // Learning: hearing the word, then what you learnt, then sharing it.
  if (card?.kind === "start") {
    tasks.push({ key: "teaching", family: "learning", title: card.title ?? "Choose your SOGP path", detail: card.summary ?? "Pick a path you can keep up with", done: false, counted: true, action: { kind: "link", href: card.href, label: card.action ?? "Choose a path" } });
  } else {
    let teaching: { title: string; href: string; done: boolean } | null = null;
    if (today?.teaching) {
      const level = card?.kind === "traditional" && card.level ? `Level ${card.level} · ` : "";
      teaching = { title: `${level}${today.teaching.title}`, href: today.teaching.href, done: today.teaching.done };
    } else if (card?.kind === "traditional" || card?.kind === "podcast") {
      // No day from the journey: the learning card still knows today's teaching.
      teaching = { title: card.kind === "traditional" ? `${card.level ? `Level ${card.level} · ` : ""}${card.title}` : card.series, href: card.href,
        done: card.kind === "podcast" && card.episodes.every(episode => episode.listened) };
    }
    if (teaching) {
      tasks.push({ key: "teaching", family: "learning", title: "Hearing the word", detail: teaching.done ? `Listened · ${teaching.title}` : teaching.title, done: teaching.done, counted: true,
        action: { kind: "link", href: teaching.href, label: teaching.done ? "Listen again" : "Listen" } });
      if (today?.assessment) {
        tasks.push({ key: "assessment", family: "learning", title: "What did you learn today", done: today.assessment.complete, counted: true,
          detail: today.assessment.complete ? "Answered" : "A few questions on today’s teaching", action: { kind: "link", href: today.assessment.href, label: today.assessment.complete ? "View" : "Answer" } });
      }
      // The card or short video from the lesson sidebar (Pastor, 11 December 2026). Nothing records a
      // share, so it never counts towards the day.
      tasks.push({ key: "share", family: "learning", title: "Share what you learnt", detail: "Turn one thing from today into a card or a short video", done: false, counted: false,
        action: { kind: "sheet", sheet: "share", label: "Share it" } });
    }
  }

  // Ministry and fellowship are for people who report (Pastor: reporting here is the report).
  if (reports) {
    const row = reports.find(item => item.category === "ministry"), meetings = reports.find(item => item.category === "meetings");
    const nil = row?.status === "Nil declared";
    // Evangelism and discipleship apart (Pastor, 11 December 2026); a nil ministry day settles both.
    const evangelism = ministry?.evangelism ?? 0, discipleship = ministry?.discipleship ?? 0;
    const either = !ministry && reportDone(row);
    // Online ministry first (Pastor, 11 December 2026): where the word was shared online, ticked in place.
    if (online) {
      tasks.push({ key: "online", family: "ministry", title: "Online ministry", done: online.length > 0, counted: true, platforms: online,
        detail: onlineLine(online) ?? "Where did you share the word online today?", action: { kind: "sheet", sheet: "online", label: "Save" } });
    }
    tasks.push({ key: "evangelism", family: "ministry", title: "Evangelism", done: nil || either || evangelism > 0, counted: true,
      detail: nil ? "Nothing to report today" : evangelism ? people(evangelism, "reached") : either ? "Reported" : "Who did you share the gospel with?",
      action: { kind: "sheet", sheet: "evangelism", label: evangelism ? "Add someone" : "Add people" } });
    tasks.push({ key: "discipleship", family: "ministry", title: "Discipleship", done: nil || either || discipleship > 0, counted: true,
      detail: nil ? "Nothing to report today" : discipleship ? people(discipleship, "followed up") : either ? "Reported" : "Who did you follow up today?",
      action: { kind: "sheet", sheet: "discipleship", label: discipleship ? "Add someone" : "Add people" } });
    tasks.push({ key: "meetings", family: "fellowship", title: "Meetings", done: reportDone(meetings), counted: true,
      detail: meetings?.status === "Nil declared" ? "No meeting today" : reportDone(meetings) ? "Added for today" : "A service or meeting you attended",
      action: { kind: "sheet", sheet: "meetings", label: reportDone(meetings) ? "Add another" : "I was there" } });
    if (assignment) {
      const set = assignment.goals > 0;
      tasks.push({ key: "assignment", family: null, title: "Natural assignment", done: set, counted: false, detail: set ? "Added for today" : "Your work or studies today",
        action: { kind: "link", href: `/dashboard/community/report/assignment?day=${encodeURIComponent(day)}`, label: set ? "Edit" : "Add it" } });
    }
  }
  return tasks;
}

/**
 * What's left under each family, and what's done (Tiimo): a finished task folds into Done.
 * Prayer Watch stays until all three watches are kept, so the rest can still be ticked.
 */
export function groupTasks(tasks: HomeTask[]) {
  const folded = (task: HomeTask) => task.done && !(task.watches && task.watches.length < 3);
  const counted = tasks.filter(task => task.counted);
  return {
    families: FAMILIES.map(family => {
      const mine = tasks.filter(task => task.family === family.key);
      return { ...family, left: mine.filter(task => !folded(task)), done: mine.filter(task => task.counted && task.done).length, total: mine.filter(task => task.counted).length };
    }).filter(family => family.left.length),
    optional: tasks.filter(task => task.family === null && !folded(task)),
    finished: tasks.filter(folded),
    done: counted.filter(task => task.done).length,
    total: counted.length,
  };
}

/** Under the welcome (user, 10 December 2026): "It’s another day in God’s purpose", until the day is done. */
export function tasksTitle(done: number, total: number) {
  return total && done === total ? "You’re all done for today" : "It’s another day in God’s purpose";
}

/** The line under the title: what the day asks, then how far it has got. */
export function tasksLead(done: number, total: number) {
  if (!total) return "";
  if (!done) return total === 1 ? "You have this task to complete today" : "You have these tasks to complete today";
  if (done === total) return `All ${total} done. Well done`;
  return `${done} of ${total} done. Keep going`;
}

/** Lagos minutes since midnight (UTC+1, no daylight saving). */
export function lagosMinutes(now = new Date()) {
  return ((now.getUTCHours() + 1) % 24) * 60 + now.getUTCMinutes();
}
