import { minutesLabel, newEpisodeHref, newEpisodeLabel, newTodayNote, type NewToday } from "@/lib/sogp/podcast-follow";
import { partOf, seriesOf } from "@/lib/sogp/podcast-series";

import type { HomeListen, HomePodcastTeaching } from "./home";

/**
 * Today's listening for someone following new episodes: the new one, then the plan's day. With only
 * one thing to hear and nothing to say about the new one, it's a plain teaching row.
 */
export function followedTeaching(newToday: NewToday, plan: HomePodcastTeaching, revision: number): HomePodcastTeaching {
  const note = newTodayNote(newToday) ?? undefined;
  const waiting = newToday.kind === "waiting";
  const items: HomeListen[] = [];
  if (newToday.kind === "episode") {
    const { episode, heard } = newToday;
    items.push({ title: seriesOf(episode.title) ? `${seriesOf(episode.title)} · ${partOf(episode.title).replace(" ", "\u00a0")}` : episode.title, line: [newEpisodeLabel(newToday), minutesLabel(episode.duration)].filter(Boolean).join(" · "),
      href: newEpisodeHref(episode.guid), listened: heard, mark: { kind: "plan", guids: [episode.guid], revision } });
  }
  if (plan?.plan) items.push({ title: plan.title, line: plan.plan.guids.length > 1 ? "Past episodes" : "Past episode", href: plan.href, listened: plan.done, mark: { kind: "plan", ...plan.plan } });
  if (!items.length) return { title: note ?? "", href: "/dashboard/podcast", done: false, items, note, waiting, optional: !waiting };
  if (items.length === 1 && !note) { const [only] = items; return { title: only!.title, href: only!.href, done: only!.listened, plan: { guids: only!.mark.guids, revision } }; }
  return { title: items[0]!.title, href: items[0]!.href, done: !waiting && items.every(item => item.listened), items, note, waiting };
}
