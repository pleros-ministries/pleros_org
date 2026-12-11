/**
 * Community Home as what to catch up on (Pastor, 6 December 2026): reports
 * first for the priority they carry, then for anyone who leads their groups,
 * then the feed and the inbox (user, 9 December 2026). Pure, shared by the page and its tests.
 */
import type { HomeReport } from "@/lib/dashboard/home";
import type { GroupsToday } from "./groups-today";

export type CatchUpItem = { key: "reports" | "feed" | "inbox" | "groups" | "updates"; title: string; detail: string; tone?: "need" | "ok" | "new"; done: boolean; waiting: boolean; href: string; label: string };

const reportIn = (row: HomeReport) => row.status === "Confirmed" || row.status === "Reported" || row.status === "Nil declared";

export function catchUpItems({ day, reports, feed, unread, groups, updates = null }: {
  day: string; reports: HomeReport[] | null; feed: { posts: number; comments: number } | null; unread: number | null; groups: GroupsToday | null;
  /** New posts in the groups you're in, from the last day; null hides the item. */
  updates?: { total: number; groups: { name: string; posts: number }[] } | null;
}): CatchUpItem[] {
  const items: CatchUpItem[] = [];
  if (reports) {
    const missing = reports.filter(row => !reportIn(row)).length;
    items.push({ key: "reports", title: "Your reports", done: !missing, waiting: missing > 0,
      detail: missing ? `${missing} pending ${missing === 1 ? "report" : "reports"}` : "All in for today", tone: missing ? "need" : "ok",
      href: `/dashboard/community/report?day=${encodeURIComponent(day)}`, label: missing ? "Fill them in" : "View" });
  }
  if (groups) {
    // A count; names only when one or two are left (user, 9 December 2026).
    const left = groups.othersCount;
    const names = groups.others.map(person => person.name);
    items.push({ key: "groups", title: "Your groups’ reports", done: left === 0, waiting: left > 0,
      detail: !left ? `All ${groups.total} reported today` : left <= 2 && names.length === left ? `Not yet: ${names.join(" and ")}` : `${left} of ${groups.total} yet to report today`,
      tone: left ? "need" : "ok", href: "/dashboard/community/oversight/reports", label: left ? "See who" : "See all" });
  }
  // Updates from your groups (Pastor, 11 December 2026), only for people in a group: the two busiest by name.
  if (updates && updates.groups.length) {
    const named = updates.groups.slice(0, 2).map(group => `${group.posts} in ${group.name}`);
    const more = updates.groups.length > 2 ? ` · ${updates.groups.length - 2} more ${updates.groups.length === 3 ? "group" : "groups"}` : "";
    items.push({ key: "updates", title: "Updates from your groups", done: false, waiting: true, detail: `${named.join(" · ")}${more}`, tone: "new",
      href: "/dashboard/community/groups", label: "Read them" });
  }
  // Feed and inbox come last (user, 9 December 2026).
  if (feed) {
    const parts = [feed.posts ? `${feed.posts} new ${feed.posts === 1 ? "post" : "posts"}` : null, feed.comments ? `${feed.comments} new ${feed.comments === 1 ? "comment" : "comments"} on your posts` : null].filter(Boolean);
    items.push({ key: "feed", title: "Feed", done: false, waiting: parts.length > 0, detail: parts.length ? parts.join(" · ") : "Nothing new today",
      tone: parts.length ? "new" : undefined, href: "/dashboard/community/feed", label: parts.length ? "Read them" : "Share something" });
  }
  if (unread != null) {
    items.push({ key: "inbox", title: "Inbox", done: false, waiting: unread > 0, detail: unread ? `${unread} ${unread === 1 ? "conversation" : "conversations"} with new messages` : "No new messages",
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
