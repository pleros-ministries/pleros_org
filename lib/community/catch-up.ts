/**
 * Community Home as what to catch up on (Pastor, 6 December 2026): reports
 * first for the priority they carry, then for anyone who leads their groups,
 * then the feed and the inbox (user, 9 December 2026). Pure, shared by the page and its tests.
 */
import type { HomeReport } from "@/lib/dashboard/home";
import type { GroupsToday } from "./groups-today";

/** `flag` is the waiting part, shown as a soft amber chip ahead of `detail` (user, 11 December 2026); `count` is what's new. */
export type CatchUpItem = { key: "reports" | "feed" | "inbox" | "groups" | "updates"; title: string; detail: string; /** A line of its own under the detail. */ note?: string; flag?: string; count?: number; tone?: "need" | "ok" | "new"; done: boolean; waiting: boolean; href: string; label: string };

const reportIn = (row: HomeReport) => row.status === "Confirmed" || row.status === "Reported" || row.status === "Nil declared";

export function catchUpItems({ day, reports, online = null, feed, unread, groups, updates = null, seen = null }: {
  day: string; reports: HomeReport[] | null;
  /** Whether Online ministry is answered today (user, 16 December 2026); null when it can't be read. */
  online?: boolean | null; feed: { posts: number; comments: number } | null; unread: number | null; groups: GroupsToday | null;
  /** New posts in the groups you're in, from the last day; null hides the item. */
  /** Who has seen your latest report: "Yesterday’s seen by Tunde Bakare" (Pastor, 29 December 2026). */
  seen?: string | null;
  updates?: { total: number; groups: { name: string; posts: number }[] } | null;
}): CatchUpItem[] {
  const items: CatchUpItem[] = [];
  if (reports) {
    // Devotion is confirmed by Submit (Pastor, 15 December 2026), so it's never a part "to fill in":
    // with everything else answered, the report is only waiting to be submitted.
    // Online ministry is answered Yes or No as the other parts are, and comes first, as it does on the page.
    const missing = [...(online === false ? [{ title: "Online ministry" }] : []), ...reports.filter(row => !reportIn(row) && row.category !== "devotional")];
    const unsubmitted = !missing.length && reports.some(row => row.category === "devotional" && !reportIn(row));
    const parts = missing.map(row => row.title);
    const waiting = missing.length > 0 || unsubmitted;
    items.push({ key: "reports", title: "Your reports", done: !waiting, waiting,
      ...(missing.length ? { flag: `${missing.length} to fill in` } : unsubmitted ? { flag: "Not submitted" } : {}),
      detail: missing.length ? (parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0]!) : unsubmitted ? "Every part answered" : "Submitted for today",
      tone: waiting ? "need" : "ok", ...(seen ? { note: seen } : {}),
      href: `/dashboard/community/report?day=${encodeURIComponent(day)}`, label: missing.length ? "Fill them in" : unsubmitted ? "Submit" : "View" });
  }
  if (groups) {
    // A count; names only when one or two are left (user, 9 December 2026).
    const left = groups.othersCount;
    const names = groups.others.map(person => person.name);
    items.push({ key: "groups", title: "Your groups’ reports", done: left === 0, waiting: left > 0,
      ...(left ? { flag: `${left} yet to report` } : {}),
      detail: !left ? `All ${groups.total} reported today` : left <= 2 && names.length === left ? names.join(" and ") : `${groups.total - left} of ${groups.total} reported today`,
      tone: left ? "need" : "ok", href: "/dashboard/community/oversight/reports", label: left ? "See who" : "See all" });
  }
  // Updates from your groups (Pastor, 11 December 2026), only for people in a group: the two busiest by name.
  if (updates && updates.groups.length) {
    const named = updates.groups.slice(0, 2).map(group => `${group.posts} in ${group.name}`);
    const more = updates.groups.length > 2 ? ` · ${updates.groups.length - 2} more ${updates.groups.length === 3 ? "group" : "groups"}` : "";
    items.push({ key: "updates", title: "Updates from your groups", done: false, waiting: true, detail: `${named.join(" · ")}${more}`, tone: "new", count: updates.total,
      href: "/dashboard/community/groups", label: "Read them" });
  }
  // Feed and inbox come last (user, 9 December 2026).
  if (feed) {
    const parts = [feed.posts ? `${feed.posts} new ${feed.posts === 1 ? "post" : "posts"}` : null, feed.comments ? `${feed.comments} new ${feed.comments === 1 ? "comment" : "comments"} on your posts` : null].filter(Boolean);
    items.push({ key: "feed", title: "Feed", done: false, waiting: parts.length > 0, ...(parts.length ? { count: feed.posts + feed.comments } : {}), detail: parts.length ? parts.join(" · ") : "Nothing new today",
      tone: parts.length ? "new" : undefined, href: "/dashboard/community/feed", label: parts.length ? "Read them" : "Share something" });
  }
  if (unread != null) {
    items.push({ key: "inbox", title: "Inbox", done: false, waiting: unread > 0, ...(unread ? { count: unread } : {}), detail: unread ? `${unread} ${unread === 1 ? "conversation" : "conversations"} with new messages` : "No new messages",
      tone: unread ? "new" : undefined, href: "/dashboard/community/messages", label: unread ? "Reply" : "Start a chat" });
  }
  return items;
}

/** The title talks to the person (user, 9 December 2026). */
export function catchUpTitle(firstName: string | null, waiting: number) {
  const line = waiting ? "here’s what to catch up on" : "you’re all caught up";
  return firstName ? `${firstName}, ${line}` : line[0].toUpperCase() + line.slice(1);
}

export function catchUpLead(waiting: number) {
  return waiting ? `${waiting} ${waiting === 1 ? "thing needs" : "things need"} you across your communities` : "Nothing waiting across your communities";
}
