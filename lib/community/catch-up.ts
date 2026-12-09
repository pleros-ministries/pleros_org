/**
 * Community Home as what to catch up on (Pastor, 6 December 2026): reports
 * first for the priority they carry, then the feed, the inbox and, for anyone
 * who leads, their groups. Pure, shared by the page and its tests.
 */
import type { HomeReport } from "@/lib/dashboard/home";
import type { GroupsToday } from "./groups-today";

export type CatchUpItem = { key: "reports" | "feed" | "inbox" | "groups"; title: string; detail: string; tone?: "need" | "ok" | "new"; done: boolean; waiting: boolean; href: string; label: string };

const listed = (names: string[]) => names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
const reportIn = (row: HomeReport) => row.status === "Confirmed" || row.status === "Reported" || row.status === "Nil declared";

export function catchUpItems({ day, reports, feed, unread, groups }: {
  day: string; reports: HomeReport[] | null; feed: { posts: number; comments: number } | null; unread: number | null; groups: GroupsToday | null;
}): CatchUpItem[] {
  const items: CatchUpItem[] = [];
  if (reports) {
    const missing = reports.filter(row => !reportIn(row)).map(row => row.title);
    items.push({ key: "reports", title: "Your reports", done: !missing.length, waiting: missing.length > 0,
      detail: missing.length ? `${listed(missing)} still to fill in` : "All in for today", tone: missing.length ? "need" : "ok",
      href: `/dashboard/community/report?day=${encodeURIComponent(day)}`, label: missing.length ? "Report" : "View" });
  }
  if (feed) {
    const parts = [feed.posts ? `${feed.posts} new ${feed.posts === 1 ? "post" : "posts"}` : null, feed.comments ? `${feed.comments} new ${feed.comments === 1 ? "comment" : "comments"} on your posts` : null].filter(Boolean);
    items.push({ key: "feed", title: "Feed", done: false, waiting: parts.length > 0, detail: parts.length ? parts.join(" · ") : "Nothing new. Share something with your community",
      tone: parts.length ? "new" : undefined, href: "/dashboard/community/feed", label: parts.length ? "Open" : "Post" });
  }
  if (unread != null) {
    items.push({ key: "inbox", title: "Inbox", done: false, waiting: unread > 0, detail: unread ? `${unread} ${unread === 1 ? "conversation" : "conversations"} with new messages` : "No new messages. Chat with someone",
      tone: unread ? "new" : undefined, href: "/dashboard/community/messages", label: unread ? "Reply" : "New chat" });
  }
  if (groups) {
    const more = groups.othersCount - groups.others.length;
    const names = groups.others.map(person => person.name);
    items.push({ key: "groups", title: "Your groups", done: groups.othersCount === 0, waiting: groups.othersCount > 0,
      detail: groups.othersCount ? `Not yet: ${listed(more > 0 ? [...names, `${more} more`] : names)}` : `All ${groups.total} reported today`,
      tone: groups.othersCount ? "need" : "ok", href: "/dashboard/community/oversight/reports", label: groups.othersCount ? "Check" : "See all" });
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
