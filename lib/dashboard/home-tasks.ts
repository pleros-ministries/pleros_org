/**
 * You Home as the day's tasks in God's purpose (Pastor, 11 December 2026, second review): numbered one
 * to nine in his order under three groups, Devotion (Prayer Watch, Bible reading, Hearing the word,
 * Assessment), Ministry (Online ministry, Evangelism, Discipleship, Meetings) and Natural assignment,
 * each ticked in place where it can be, finished ones staying in their place.
 * Pure, so the page, the preview and the tests share it.
 */
import { onlineLine } from "@/lib/community/online-ministry";
import type { HomeLearningCard, HomeListen, HomeMonth, HomeReport, HomeToday, TeachingHeard } from "./home";

export type HomeFamily = "devotion" | "ministry" | "assignment";
export type HomeTaskKey = "prayer" | "bible" | "teaching" | "assessment" | "online" | "evangelism" | "discipleship" | "meetings" | "assignment";
/** How a task is done: on a page, in a sheet, or ticked right in its box. */
export type HomeTaskAction =
  | { kind: "link"; href: string; label: string }
  | { kind: "sheet"; sheet: "prayer" | "bible" | "evangelism" | "discipleship" | "meetings" | "share" | "online"; label: string };
export type HomeTask = {
  key: HomeTaskKey;
  family: HomeFamily;
  title: string;
  detail: string;
  done: boolean;
  /** Counts towards the day: everything but the optional Natural assignment, and Online ministry when where it was shared can't be reported. */
  counted: boolean;
  action: HomeTaskAction;
  /** Prayer Watch: the watches kept today, ticked in place when Home has today's data. */
  watches?: string[];
  /** Hearing the word: ticked as heard in one tap, beside Listen (user, 11 December 2026). */
  heard?: TeachingHeard;
  /** Following new episodes: each thing to hear today, played and ticked on its own line. */
  listens?: HomeListen[];
  /** Hearing the word on the Video series path: watched, not listened to. */
  watch?: boolean;
  /** Bible reading: today's planned reading, logged with one tap. */
  reading?: string;
  /** Online ministry: where the word was shared online today, reported in place; absent when it can't be reported. */
  platforms?: string[];
  /** Online ministry: a teaching to share from (the card or short video). */
  canShare?: boolean;
  /** A ministry part answered No in My reports: the reason given. */
  reason?: string;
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
  /** Today's No answers, by part, with their reasons. */
  reasons?: Partial<Record<"evangelism" | "discipleship" | "meetings" | "online", string>> | null;
  /** Today's natural assignment, for people who report. */
  assignment?: { goals: number } | null;
  /** Lagos minutes since midnight, for the next Prayer Watch. */
  minutesNow: number;
};

export const FAMILIES: { key: HomeFamily; label: string }[] = [
  { key: "devotion", label: "Devotion" }, { key: "ministry", label: "Ministry" }, { key: "assignment", label: "Natural assignment" },
];
/** The Pastor's order, one to nine (11 December 2026). */
const ORDER: HomeTaskKey[] = ["prayer", "bible", "teaching", "assessment", "online", "evangelism", "discipleship", "meetings", "assignment"];

const WATCHES = [{ at: 5 * 60 + 30, label: "5:30 am" }, { at: 12 * 60 + 30, label: "12:30 pm" }, { at: 20 * 60 + 30, label: "8:30 pm" }];
const reportDone = (row: HomeReport | undefined) => row?.status === "Reported" || row?.status === "Nil declared";
const people = (count: number, verb: string) => `${count} ${count === 1 ? "person" : "people"} ${verb}`;

/** "2 to hear today", then "All heard for today" ("to watch", "All watched" for videos); a new episode still to come this morning keeps the row open. */
export function listensState(items: Pick<HomeListen, "listened">[], about: { note?: string; waiting?: boolean; watch?: boolean } | null | undefined) {
  const left = items.filter(item => !item.listened).length, done = !left && !about?.waiting;
  return { done, detail: done ? `All ${about?.watch ? "watched" : "heard"} for today` : about?.note ?? `${left} to ${about?.watch ? "watch" : "hear"} today` };
}

export function homeTasks({ day, card, today, month, reports, ministry, online, reasons, assignment, minutesNow }: HomeTasksInput): HomeTask[] {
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
    tasks.push({ key: "teaching", family: "devotion", title: card.title ?? "Choose your SOGP path", detail: card.summary ?? "Pick a path you can keep up with", done: false, counted: true, action: { kind: "link", href: card.href, label: card.action ?? "Choose a path" } });
  } else {
    let teaching: { title: string; href: string; done: boolean } | null = null;
    if (today?.teaching) {
      // The teaching's own level: the card may already be on the next one.
      const number = today.teaching.podcast ? null : today.teaching.level ?? (card?.kind === "traditional" ? card.level : null);
      const level = number ? `Level ${number} · ` : "";
      teaching = { title: `${level}${today.teaching.title}`, href: today.teaching.href, done: today.teaching.done };
    } else if (card?.kind === "traditional" || card?.kind === "podcast") {
      // No day from the journey: the learning card still knows today's teaching.
      teaching = { title: card.kind === "traditional" ? `${card.level ? `Level ${card.level} · ` : ""}${card.title}` : card.series, href: card.href,
        done: card.kind === "podcast" && card.episodes.every(episode => episode.listened) };
    }
    const following = today?.teaching?.items, watch = Boolean(today?.teaching?.watch), verb = watch ? "Watch" : "Listen", heardWord = watch ? "Watched" : "Listened";
    if (teaching && following) {
      const { note, optional } = today!.teaching!;
      tasks.push({ key: "teaching", family: "devotion", title: "Hearing the word", ...(following.length ? listensState(following, today!.teaching) : { done: false, detail: note ?? "" }), counted: !optional, listens: following, ...(watch ? { watch } : {}),
        action: { kind: "link", href: teaching.href, label: following.length ? verb : "See every episode" } });
    } else if (teaching) {
      tasks.push({ key: "teaching", family: "devotion", title: "Hearing the word", detail: teaching.done ? `${heardWord} · ${teaching.title}` : teaching.title, done: teaching.done, counted: true, ...(watch ? { watch } : {}),
        ...(today?.teaching?.heard ? { heard: today.teaching.heard } : {}),
        action: { kind: "link", href: teaching.href, label: teaching.done ? `${verb} again` : verb } });
      if (today?.assessment) {
        tasks.push({ key: "assessment", family: "devotion", title: "Assessment", done: today.assessment.complete, counted: true,
          detail: today.assessment.complete ? "Answered" : "A few questions on today’s teaching", action: { kind: "link", href: today.assessment.href, label: today.assessment.complete ? "View" : "Answer" } });
      }
    }
  }

  // Ministry and fellowship are for people who report (Pastor: reporting here is the report).
  if (reports) {
    const row = reports.find(item => item.category === "ministry"), meetings = reports.find(item => item.category === "meetings");
    const nil = row?.status === "Nil declared";
    // Evangelism and discipleship apart (Pastor, 11 December 2026); a nil ministry day settles both.
    const evangelism = ministry?.evangelism ?? 0, discipleship = ministry?.discipleship ?? 0;
    const either = !ministry && reportDone(row);
    // Evangelism is in person only; online is its own task (Pastor, 11 December 2026, second review).
    // Each part is a plus on Home (user, 16 December 2026: Yes or No belongs to My reports); a No given
    // there counts it as answered and shows its reason.
    const no = { evangelism: reasons?.evangelism, discipleship: reasons?.discipleship, meetings: reasons?.meetings };
    const evangelismDone = nil || either || evangelism > 0 || Boolean(no.evangelism);
    tasks.push({ key: "evangelism", family: "ministry", title: "Evangelism", done: evangelismDone, counted: true,
      detail: evangelism ? people(evangelism, "reached") : no.evangelism ?? (nil ? "Nothing to report today" : either ? "Reported" : "Who heard the gospel from you today?"),
      ...(no.evangelism && !evangelism ? { reason: no.evangelism } : {}),
      action: { kind: "sheet", sheet: "evangelism", label: evangelism ? "Add someone" : "Add people" } });
    const discipleshipDone = nil || either || discipleship > 0 || Boolean(no.discipleship);
    tasks.push({ key: "discipleship", family: "ministry", title: "Discipleship", done: discipleshipDone, counted: true,
      detail: discipleship ? people(discipleship, "followed up") : no.discipleship ?? (nil ? "Nothing to report today" : either ? "Reported" : "Who did you follow up today?"),
      ...(no.discipleship && !discipleship ? { reason: no.discipleship } : {}),
      action: { kind: "sheet", sheet: "discipleship", label: discipleship ? "Add someone" : "Add people" } });
    const meetingsDone = reportDone(meetings) || Boolean(no.meetings);
    const meetingNo = meetings?.status === "Nil declared" || (Boolean(no.meetings) && !reportDone(meetings));
    tasks.push({ key: "meetings", family: "ministry", title: "Meetings", done: meetingsDone, counted: true,
      detail: meetingNo ? no.meetings ?? "No meeting today" : reportDone(meetings) ? "Added for today" : "A service or meeting you attended",
      ...(meetingNo && no.meetings ? { reason: no.meetings } : {}),
      action: { kind: "sheet", sheet: "meetings", label: reportDone(meetings) && !meetingNo ? "Add another" : "I was there" } });
    if (assignment) {
      const set = assignment.goals > 0;
      // Optional, so it keeps its number but never counts towards the day (user, 12 December 2026).
      tasks.push({ key: "assignment", family: "assignment", title: "Natural assignment", done: set, counted: false, detail: set ? "Added for today" : "Your work or studies today",
        action: { kind: "link", href: `/dashboard/assignment?day=${encodeURIComponent(day)}`, label: set ? "Edit" : "Add it" } });
    }
  }
  // Online ministry on its own (Pastor, 11 December 2026, second review): share what you learnt (the card
  // or short video), or report where you shared the word. It counts when it can be reported.
  const canShare = tasks.some(task => task.key === "teaching") && card?.kind !== "start";
  const reportable = Boolean(reports && online);
  if (canShare || reportable) {
    const shared = reportable ? online! : [];
    // Reported, it's a plus to say where you shared, like the others; otherwise it's Share alone.
    const onlineNo = reportable && !shared.length ? reasons?.online : undefined;
    const answered = shared.length > 0 || Boolean(onlineNo);
    tasks.push({ key: "online", family: "ministry", title: "Online ministry", done: answered, counted: reportable,
      detail: onlineLine(shared) || onlineNo || (reportable ? "Share the word online, then say where" : "Share what you learnt today"),
      ...(reportable ? { platforms: shared } : {}), canShare,
      ...(onlineNo ? { reason: onlineNo } : {}),
      action: { kind: "sheet", sheet: canShare ? "share" : "online", label: canShare ? "Share it" : "Report where you shared" } });
  }
  return tasks.sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
}

/**
 * Each group's tasks in the day's order, each numbered one onwards across the groups (Pastor, 11
 * December 2026), and how far it has got. Finished tasks stay in their place, so nothing moves.
 */
export function groupTasks(tasks: HomeTask[]) {
  const counted = tasks.filter(task => task.counted);
  const numbered = tasks.map((task, index) => ({ ...task, number: index + 1 }));
  return {
    families: FAMILIES.map(family => {
      const mine = numbered.filter(task => task.family === family.key);
      return { ...family, tasks: mine, done: mine.filter(task => task.counted && task.done).length, total: mine.filter(task => task.counted).length };
    }).filter(family => family.tasks.length),
    done: counted.filter(task => task.done).length,
    total: counted.length,
  };
}

/** Under the welcome (user, 10 December 2026): "It’s another day in God’s purpose", until the day is done. */
export function tasksTitle(done: number, total: number) {
  return total && done === total ? "You’re all done for today" : "It’s another day in God’s purpose";
}

/** The line under the title: the day's ask and the count in one (user, 11 December 2026), no pill. */
export function tasksLead(done: number, total: number) {
  if (!total) return "";
  if (done === total) return `All ${total} of today’s tasks done. Well done`;
  return `${total === 1 ? "You have this task" : "You have these tasks"} to complete today · ${done} of ${total} done`;
}

/** Lagos minutes since midnight (UTC+1, no daylight saving). */
export function lagosMinutes(now = new Date()) {
  return ((now.getUTCHours() + 1) % 24) * 60 + now.getUTCMinutes();
}
