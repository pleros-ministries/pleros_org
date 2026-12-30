import type { SeenBy } from "@/lib/community/report-seen";
import { MEETING_LABEL, type NoPart } from "@/lib/community/meeting-report";
import type { NoReasons, OwnMeetingDetail } from "@/lib/db/queries/report-answers";
import { dailyCategoryStatus, type DailyReportCategory, type DailyReportDeclaration, type DailyReportStatus } from "@/lib/community/daily-report";
import { MINISTRY_FIELDS, type ActivityLine } from "@/lib/community/ministry-report";
import type { MinistryContact } from "@/lib/community/reporting-v3";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";
import { teachingLabel, type MinistryEdit } from "@/lib/community/report-popups";
import { prayerSessionsLine } from "@/lib/prayer-watch-session";
import type { BibleDay, TeachingReport } from "@/lib/db/queries/report-popups";

import type { MeetingDraft, MeetingInitial } from "../answer-sheets";

/** What a devotion save shows before the page refreshes; undefined fields fall back to the server's data. */
export type DevotionOverride = { date: string; prayer?: string[]; times?: string[]; bible?: string; teaching?: string };
export type DevotionPatch = Omit<DevotionOverride, "date">;
export type SaveResult = { ok: boolean; error?: string };
export type OptimisticSave = (patch: DevotionPatch, action: () => Promise<SaveResult>) => void;

export type Popup = "biblePlan" | "bibleToday" | "prayerWatch" | "teaching" | "evangelism" | "discipleship" | "meeting";
export type MinistryPart = "evangelism" | "discipleship";
export type DraftMeeting = MeetingDraft & { id: number };
export type Lesson = { lessonId: number; title: string; href: string; heard: boolean; assessed: boolean;
  /** Heard on an earlier day and still to be answered: ticked, but not one of today's done tasks. */
  heardEarlier?: boolean };
export type Devotion = { prayerWatch: string[]; prayerTimes?: string[]; bible: { chapters: number; book: string; chapter: number } | null };
export type MeetingDetails = { activityId: number; reportingRole: string; taught: string | null; shared?: boolean; attended?: boolean; peopleBrought?: number; totalAttendance?: number | null };
export type DayState = "complete" | "partial" | "missing";

export type DailyReportSectionsProps = {
  today: string; days: string[]; selected: string; activities: MemberActivity[]; pleros: ActivityLine[];
  /** Saved evangelism and discipleship reports that reopen in their pop-up, by activity id. */
  edits?: Record<number, MinistryEdit>;
  /** The day's raw Prayer Watch sessions and Bible reading, for filling them in place. */
  devotion?: Devotion;
  declarations: { category: string; declaration: string }[];
  meetingDetails: MeetingDetails[];
  enabled: boolean;
  week?: Record<string, DayState> | null;
  /** The pop-up forms need the reporting v3 schema; without it the ministry rows link to the step forms. */
  inline: boolean;
  contacts?: MinistryContact[];
  /** Reasons given for a No this day (migration 0075). */
  noReasons?: NoReasons;
  /** Meetings reported through the meetings pop-up: led or attended, times, numbers. */
  meetingReports?: OwnMeetingDetail[];
  /** Venues of meetings this person led before, to pick from. */
  venues?: string[];
  /** Sample data under /preview: answers and meetings show on screen only, and the other pop-ups stay shut. */
  preview?: boolean;
  /** The Bible reading plan and where it stands on this day (migration 0068). */
  bibleDay?: BibleDay;
  teaching?: TeachingReport | null;
  /** Migration 0068 is applied: plans and Teaching notes can be saved. */
  popupsReady?: boolean;
  /** Where the word was shared online this day (migration 0085); undefined hides the row. */
  online?: string[];
  /** The day's natural assignment (migration 0073), for the Other reports card; undefined hides it. */
  assignment?: { goals: number; todos: number; done: number };
  /** The day's Doctrinal teaching and quiz, for Hearing the word and Assessment as on You Home. */
  lesson?: Lesson | null;
  /** Who has seen this day's report (Pastor, 29 December 2026). */
  seenBy?: SeenBy[];
};

export const PART_KIND = { evangelism: "outreach", discipleship: "follow_up" } as const;
export const MEETING_KIND_LABEL: Record<string, string> = { teaching_meeting: MEETING_LABEL.teaching, prayer_meeting: MEETING_LABEL.prayer, outreach_meeting: MEETING_LABEL.outreach };
export const SAVE_FAILED = "That couldn’t be saved. Try again.";

// Stable empty defaults, so children that compare props don't redraw for nothing.
export const NO_EDITS: Record<number, MinistryEdit> = {};
export const NO_CONTACTS: MinistryContact[] = [];
export const NO_REASONS: NoReasons = {};
export const NO_MEETING_REPORTS: OwnMeetingDetail[] = [];
export const NO_VENUES: string[] = [];

export const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
export const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" });
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
export const longDate = (date: Date) => `${weekday.format(date)}, ${dayMonth.format(date)}`;
export const utcDate = (dateKey: string) => new Date(`${dateKey}T00:00:00Z`);
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "12 reached · 3 saved" from an activity's stored numbers. */
export function numbersLine(activity: MemberActivity) {
  const parts = MINISTRY_FIELDS
    .map(field => ({ field, value: (activity as unknown as Record<string, number | null>)[field.key] ?? 0 }))
    .filter(row => row.value > 0)
    .map(row => `${row.value} ${row.field.short.toLowerCase()}`);
  if (parts.length) return parts.join(" · ");
  return activity.kind === "outreach" && !activity.peopleCount ? "reach not counted" : plural(activity.peopleCount, "person", "people");
}

/**
 * A saved part's line, for the whole day (14 December 2026: pop-up reports read "0 people"): the people
 * saved with it, or an older report's own counts. "2 people followed up", "3 people reached · 1 saved".
 */
export function partLine(part: MinistryPart, saved: MemberActivity[]) {
  const sum = (count: (activity: MemberActivity) => number) => saved.reduce((total, activity) => total + count(activity), 0);
  if (part === "discipleship") {
    const people = sum(activity => Math.max(activity.peopleCount, activity.followUps));
    return people ? `${plural(people, "person", "people")} followed up` : "Reported";
  }
  const reached = sum(activity => Math.max(activity.peopleCount, activity.reachedOnline + activity.reachedOffline));
  const outcomes = (["saved", "filled", "healed"] as const).map(key => [key, sum(activity => activity[key])] as const).filter(([, n]) => n > 0).map(([key, n]) => `${n} ${key}`);
  return [reached ? `${plural(reached, "person", "people")} reached` : "Reach not counted", ...outcomes].join(" · ");
}

const isMinistry = (activity: MemberActivity) => activity.kind === "outreach" || activity.kind === "follow_up";

/** The day's evangelism and discipleship in a line, for the meetings pop-up; null when there's none. */
export function ministryLineOf(ministry: MemberActivity[]) {
  return [
    ...ministry.filter(row => row.kind === "outreach").slice(0, 1).map(row => `Evangelism: ${numbersLine(row)}`),
    ...ministry.filter(row => row.kind === "follow_up").slice(0, 1).map(row => `Discipleship: ${numbersLine(row)}`),
  ].join(" · ") || null;
}

/** A saved meeting's answers, to reopen it in the meetings pop-up; null when it can't be reopened. */
export function meetingInitial(activity: MemberActivity, detail: OwnMeetingDetail | undefined): MeetingInitial | null {
  const kind = activity.kind === "teaching_meeting" ? "teaching" : activity.kind === "prayer_meeting" ? "prayer" : null;
  if (!detail || !kind) return null;
  return { kind, role: detail.role, brought: detail.peopleBrought, emphasis: activity.title ?? "", from: detail.startsAt?.slice(0, 5) ?? "", to: detail.endsAt?.slice(0, 5) ?? "", venue: activity.location ?? "", workers: detail.workers, members: detail.members, note: activity.note ?? "" };
}

/**
 * Prayer Watch's recorded line: what was just saved, the day's watches and other times, or the older line.
 * A day with watches kept counts as prayed even with no other times, as on You Home (14 December 2026: it
 * read "2 of 3 watches kept" but Devotion left it out).
 */
function prayerLineOf(shown: DevotionOverride, devotion: Devotion | undefined, line: (key: ActivityLine["key"]) => string | null) {
  if (shown.prayer !== undefined) return prayerSessionsLine(shown.prayer, shown.times ?? devotion?.prayerTimes ?? []);
  return (devotion && prayerSessionsLine(devotion.prayerWatch, devotion.prayerTimes ?? [])) ?? line("prayerWatch");
}

function bibleDetailOf(shown: DevotionOverride, logged: BibleDay["logged"], reading: BibleDay["reading"], popupsReady: boolean) {
  if (shown.bible) return shown.bible;
  if (logged) return `${plural(logged.chapters, "chapter")}, now at ${logged.book} ${logged.chapter}`;
  if (reading) return `${reading.label} · ${plural(reading.chapters, "chapter")}`;
  return popupsReady ? "Choose a chapters-a-day plan" : "Not recorded";
}

function teachingDetailOf(shown: DevotionOverride, sogp: string | null, podcast: string | null, video: string | null, teaching: TeachingReport | null) {
  return shown.teaching ?? ([sogp ? `SOGP: ${sogp}` : null, podcast ? `podcast: ${podcast}` : null, video ? `${video} watched` : null].filter(Boolean).join(" · ")
    || (teaching ? `${teachingLabel(teaching.source, teaching.otherTitle)}${teaching.note ? " · note added" : ""}` : "SOGP, podcast or other"));
}

/** Where the day's devotion stands: what's done and the line each row shows. */
export function devotionState({ pleros, devotion, teaching, shown, bibleDay, popupsReady }: {
  pleros: ActivityLine[]; devotion: Devotion | undefined; teaching: TeachingReport | null; shown: DevotionOverride; bibleDay: BibleDay | undefined; popupsReady: boolean;
}) {
  const line = (key: ActivityLine["key"]) => pleros.find(row => row.key === key)?.detail ?? null;
  const sogpDetail = line("sogp"), podcastDetail = line("podcast"), videoDetail = line("video");
  const plan = bibleDay?.plan ?? null, reading = bibleDay?.reading ?? null;
  const bibleLogged = bibleDay?.logged ?? devotion?.bible ?? null;
  const prayerLine = prayerLineOf(shown, devotion, line);
  return {
    sogpDetail, podcastDetail, plan, reading, bibleLogged, prayerLine,
    teachingDone: Boolean(sogpDetail || podcastDetail || videoDetail || teaching || shown.teaching),
    bibleDone: shown.bible !== undefined ? Boolean(shown.bible) : Boolean(devotion?.bible ?? line("bible")),
    prayerDone: Boolean(prayerLine),
    kept: shown.prayer ?? devotion?.prayerWatch ?? [],
    otherTimes: shown.times ?? devotion?.prayerTimes ?? [],
    bibleDetail: bibleDetailOf(shown, bibleLogged, reading, popupsReady),
    teachingDetail: teachingDetailOf(shown, sogpDetail, podcastDetail, videoDetail, teaching),
  };
}
export type DevotionState = ReturnType<typeof devotionState>;

/**
 * Where the day's answers stand. Each part is answered by something saved, a reason for No, or an older
 * "nothing" for the day; the report counts as sent once every category is in.
 */
export function answersState({ activities, declarations, devotionActive, reasonOf, drafts }: {
  activities: MemberActivity[]; declarations: { category: string; declaration: string }[]; devotionActive: boolean;
  reasonOf: (part: NoPart) => string | null; drafts: DraftMeeting[];
}) {
  const ministry = activities.filter(isMinistry);
  const meetings = activities.filter(activity => !isMinistry(activity));
  const declared = (key: DailyReportCategory) => (declarations.find(row => row.category === key)?.declaration ?? null) as DailyReportDeclaration | null;
  const statuses: Record<DailyReportCategory, DailyReportStatus> = {
    devotional: dailyCategoryStatus({ category: "devotional", declaration: declared("devotional"), activityCount: 0, hasDevotionalActivity: devotionActive }),
    ministry: dailyCategoryStatus({ category: "ministry", declaration: declared("ministry"), activityCount: ministry.length, hasDevotionalActivity: false }),
    meetings: dailyCategoryStatus({ category: "meetings", declaration: declared("meetings"), activityCount: meetings.length, hasDevotionalActivity: false }),
  };
  const partAnswered = (part: MinistryPart) => ministry.some(row => row.kind === PART_KIND[part]) || Boolean(reasonOf(part)) || statuses.ministry === "nil";
  const answered = { evangelism: partAnswered("evangelism"), discipleship: partAnswered("discipleship"), meetings: meetings.length > 0 || drafts.length > 0 || Boolean(reasonOf("meetings")) || statuses.meetings === "nil" };
  return {
    ministry, meetings, statuses, answered,
    submitted: Object.values(statuses).every(status => status !== "missing"),
    allAnswered: answered.evangelism && answered.discipleship && answered.meetings,
  };
}

/** The tasks in You Home's order, numbered as Home numbers them. */
export function taskNumbers({ lesson, showOnline, assignment }: { lesson: boolean; showOnline: boolean; assignment: boolean }) {
  const order = ["prayer", "bible", "teaching", ...(lesson ? ["assessment"] : []), ...(showOnline ? ["online"] : []), "evangelism", "discipleship", "meetings", ...(assignment ? ["assignment"] : [])];
  return Object.fromEntries(order.map((key, index) => [key, index + 1])) as Record<string, number>;
}

/** The props with their stable empty defaults filled in. */
export function withDefaults(props: DailyReportSectionsProps) {
  return {
    ...props,
    edits: props.edits ?? NO_EDITS, week: props.week ?? null, contacts: props.contacts ?? NO_CONTACTS, noReasons: props.noReasons ?? NO_REASONS,
    meetingReports: props.meetingReports ?? NO_MEETING_REPORTS, venues: props.venues ?? NO_VENUES, teaching: props.teaching ?? null,
    popupsReady: props.popupsReady ?? false, lesson: props.lesson ?? null, preview: props.preview ?? false,
  };
}

/** Which Bible pop-up opens: today's planned reading, the plan picker, or a free entry. */
export const bibleSheetFor = (planned: boolean, popupsReady: boolean): Popup => planned ? "bibleToday" : popupsReady ? "biblePlan" : "bibleToday";

/** The pop-up a part's Change to Yes opens. */
export const popupForPart = (part: Exclude<NoPart, "online">): Popup => part === "meetings" ? "meeting" : part;

/** How many of each group's counted tasks are done; Natural assignment is optional and never counted. */
export function taskCounts({ devotion, answered, heard, lesson, online }: {
  devotion: DevotionState; answered: { evangelism: boolean; discipleship: boolean; meetings: boolean }; heard: boolean; lesson: Lesson | null;
  /** Whether Online ministry is answered (Yes or No); undefined when the row isn't shown. */
  online: boolean | undefined;
}) {
  const hearingDone = devotion.teachingDone || heard;
  const devotionParts = [devotion.prayerDone, devotion.bibleDone, hearingDone, ...(lesson ? [lesson.assessed] : [])];
  const ministryParts = [...(online !== undefined ? [online] : []), answered.evangelism, answered.discipleship, answered.meetings];
  const devotionCount = devotionParts.filter(Boolean).length, ministryCount = ministryParts.filter(Boolean).length;
  return {
    hearingDone,
    devotion: `${devotionCount} of ${devotionParts.length}`, ministry: `${ministryCount} of ${ministryParts.length}`,
    reported: devotionCount + ministryCount, total: devotionParts.length + ministryParts.length,
  };
}
