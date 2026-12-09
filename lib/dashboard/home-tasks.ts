/**
 * You Home as the day's tasks in God's purpose (Pastor, 6 December 2026):
 * "you have 1 of 5 tasks done today", then each task with what's left first.
 * Pure, so the page, the preview and the tests share it.
 */
import type { HomeLearningCard, HomeMonth, HomeReport, HomeToday } from "./home";

export type HomeTaskKey = "teaching" | "prayer" | "bible" | "ministry" | "meetings" | "assignment";
/** How a task is reported: in place on Home, or on a page. */
export type HomeTaskAction = { kind: "link"; href: string; label: string } | { kind: "sheet"; sheet: "prayer" | "bible" | "ministry" | "meetings"; label: string };
export type HomeTask = { key: HomeTaskKey; title: string; detail: string; done: boolean; optional?: boolean; action: HomeTaskAction };

export type HomeTasksInput = {
  day: string;
  card?: HomeLearningCard;
  today?: HomeToday | null;
  month?: HomeMonth | null;
  /** Today's report parts, for people who report; null when they don't or it can't be read. */
  reports?: HomeReport[] | null;
  /** Today's natural assignment, for people who report. */
  assignment?: { goals: number } | null;
  /** Lagos minutes since midnight, for the next Prayer Watch. */
  minutesNow: number;
};

const WATCHES = [{ at: 5 * 60 + 30, label: "5:30 am" }, { at: 12 * 60 + 30, label: "12:30 pm" }, { at: 20 * 60 + 30, label: "8:30 pm" }];
const reportDone = (row: HomeReport | undefined) => row?.status === "Reported" || row?.status === "Nil declared";

export function homeTasks({ day, card, today, month, reports, assignment, minutesNow }: HomeTasksInput): HomeTask[] {
  const tasks: HomeTask[] = [];
  const myReports = `/dashboard/community/report?day=${encodeURIComponent(day)}`;

  // Today's teaching, or choosing a path first; nothing once SOGP is finished or withdrawn.
  if (card?.kind === "start") {
    tasks.push({ key: "teaching", title: card.title ?? "Choose your SOGP path", detail: card.summary ?? "Pick a path you can keep up with", done: false, action: { kind: "link", href: card.href, label: card.action ?? "Choose" } });
  } else if (today?.teaching) {
    const podcast = card?.kind === "podcast";
    const level = card?.kind === "traditional" && card.level ? `Level ${card.level} · ` : "";
    tasks.push({ key: "teaching", title: "Today’s teaching", detail: today.teaching.done ? (podcast ? "Listened" : "Done") : `${level}${today.teaching.title}`, done: today.teaching.done,
      action: { kind: "link", href: today.teaching.href, label: today.teaching.done ? "Open" : "Listen" } });
  } else if (card?.kind === "traditional" || card?.kind === "podcast") {
    // No day from the journey: the learning card still knows today's teaching.
    const done = card.kind === "podcast" && card.episodes.every(episode => episode.listened);
    tasks.push({ key: "teaching", title: "Today’s teaching", done,
      detail: done ? "Listened" : card.kind === "traditional" ? `${card.level ? `Level ${card.level} · ` : ""}${card.title}` : card.series,
      action: { kind: "link", href: card.href, label: done ? "Open" : "Listen" } });
  }
  // Prayer Watch and Bible reading need somewhere to report them: Home's month, or My reports.
  if (!month && !reports) return tasks;

  // Prayer Watch and Bible reading open the same sheets as My reports, when Home has today's data.
  const inSheet = Boolean(month?.devotion?.[day]);
  const todayDay = month?.days[day];
  const watches = todayDay?.prayer ?? 0;
  const prayed = watches > 0 || Boolean(today?.prayerWatch.complete);
  const next = WATCHES.find(watch => watch.at > minutesNow);
  tasks.push({ key: "prayer", title: "Prayer Watch", done: prayed,
    detail: prayed ? (watches > 1 ? `${watches} watches reported` : "Reported") : next ? `Next watch at ${next.label}` : "Report any watch you kept today",
    action: inSheet ? { kind: "sheet", sheet: "prayer", label: prayed ? "Edit" : "Report" } : { kind: "link", href: myReports, label: prayed ? "Edit" : "Report" } });

  const read = Boolean(todayDay?.bible);
  const reading = month?.devotion?.[day]?.bibleDay.reading;
  tasks.push({ key: "bible", title: "Bible reading", done: read,
    detail: read ? "Read" : reading ? `${reading.label}${reading.chapters > 1 ? ` · ${reading.chapters} chapters` : ""}` : "Log what you read today",
    action: inSheet ? { kind: "sheet", sheet: "bible", label: read ? "Edit" : "Report" } : { kind: "link", href: myReports, label: read ? "Edit" : "Report" } });

  // Ministry and meetings are for people who report (Pastor: reporting here is the report).
  if (reports) {
    const ministry = reports.find(row => row.category === "ministry"), meetings = reports.find(row => row.category === "meetings");
    tasks.push({ key: "ministry", title: "Ministry", done: reportDone(ministry),
      detail: ministry?.status === "Nil declared" ? "Nothing to report today" : reportDone(ministry) ? "Reported" : "Evangelism or discipleship",
      action: { kind: "sheet", sheet: "ministry", label: reportDone(ministry) ? "Add" : "Report" } });
    tasks.push({ key: "meetings", title: "Meetings", done: reportDone(meetings),
      detail: meetings?.status === "Nil declared" ? "No meeting today" : reportDone(meetings) ? "Reported" : "A service or meeting you attended",
      // In place, like ministry (user, 9 December 2026): never a trip to My reports.
      action: { kind: "sheet", sheet: "meetings", label: reportDone(meetings) ? "Add" : "Report" } });
    // Optional, so it never counts towards the day.
    if (assignment) {
      const set = assignment.goals > 0;
      tasks.push({ key: "assignment", title: "Natural assignment", optional: true, done: set, detail: set ? "Reported" : "Your work or studies today",
        action: { kind: "link", href: `/dashboard/community/report/assignment?day=${encodeURIComponent(day)}`, label: set ? "Edit" : "Report" } });
    }
  }
  return tasks;
}

/** What's left first, finished tasks after, each group in the day's order; optional tasks stay apart. */
export function orderTasks(tasks: HomeTask[]) {
  const counted = tasks.filter(task => !task.optional);
  return {
    counted: [...counted.filter(task => !task.done), ...counted.filter(task => task.done)],
    optional: tasks.filter(task => task.optional),
    done: counted.filter(task => task.done).length,
    total: counted.length,
    /** Each task keeps its number in the day's order, wherever it sits. */
    number: (task: HomeTask) => counted.indexOf(task) + 1,
  };
}

/** The title talks about what's left (user, 9 December 2026): "You have 5 tasks pending today". */
export function tasksTitle(done: number, total: number) {
  const left = total - done;
  if (!left) return "You’re all done for today";
  return `You have ${left} ${left === 1 ? "task" : "tasks"} pending today`;
}

/** The line under the title follows how far the day has got. */
export function tasksLead(done: number, total: number) {
  if (!total) return "";
  if (!done) return "Your tasks in God’s purpose. Let’s get started";
  if (done === total) return `All ${total} done. Well done`;
  return `${done} of ${total} done. Keep going`;
}

/** Lagos minutes since midnight (UTC+1, no daylight saving). */
export function lagosMinutes(now = new Date()) {
  return ((now.getUTCHours() + 1) % 24) * 60 + now.getUTCMinutes();
}
