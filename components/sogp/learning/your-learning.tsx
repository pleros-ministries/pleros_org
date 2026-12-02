import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarCheckIcon, CalendarDaysIcon, ChevronRightIcon, HistoryIcon, InfoIcon, ListMusicIcon, MessageCircleQuestionIcon, RepeatIcon, UserRoundIcon } from "lucide-react";

import styles from "@/components/community/discipleship/discipleship-group.module.css";
import type { LearningHubData } from "@/lib/dashboard/learning-hub";
import type { LearningViewData } from "@/lib/sogp/learning-view";

/**
 * Your learning: the quiet list of links at the foot of Learning, where people look
 * for settings. It came from the SOGP page, folded into Learning on 2 December 2026
 * (user): SOGP is all three paths, so Learning is its one place.
 */
export function YourLearning({ hub, followUp }: { hub: LearningHubData; followUp: LearningViewData["followUp"] }) {
  const plan = hub.path === "podcast_one" || hub.path === "podcast_two" || hub.path === "doctrinal";
  const personal = hub.path === "doctrinal";
  const tools: Array<{ href: string; icon: ReactNode; title: string; meta: string }> = [
    // Your path above already opens the path page once there's a month to show.
    ...(hub.month ? [] : [{ href: "/dashboard/sogp/path", icon: <RepeatIcon />, title: "Change path or pace", meta: hub.paceLabel }]),
    ...(plan && !hub.planless ? [{ href: "/dashboard/sogp/plan", icon: <ListMusicIcon />, title: personal ? "Your teachings" : "Your tracklist", meta: personal ? "The teachings in your path" : "The episodes in your plan" }] : []),
    { href: "/dashboard/sogp/history", icon: <HistoryIcon />, title: "History", meta: plan ? `${hub.card.done} ${personal ? "teachings" : "episodes"} listened` : `${hub.doneCount} ${hub.doneCount === 1 ? "teaching" : "teachings"} done` },
    { href: "/dashboard/sogp/reviews", icon: <CalendarCheckIcon />, title: "Group reviews", meta: hub.review ? `Next: ${hub.review.when}` : "Weekly, with your group" },
    { href: hub.discipler ? "/dashboard/community/discipleship" : "/dashboard/community/ask", icon: <MessageCircleQuestionIcon />, title: "Ask about a teaching", meta: hub.discipler ? `${hub.discipler.firstName} answers` : "Pleros answers" },
    { href: followUp ? "/dashboard/sogp/follow-up/welcome" : "/dashboard/sogp/follow-up", icon: <UserRoundIcon />, title: "Your follow-up person", meta: followUp?.name ?? "Assigned soon" },
    ...(hub.state === "start" ? [] : [{ href: "/dashboard/sogp/month", icon: <CalendarDaysIcon />, title: "This month", meta: `${hub.journey.month}: what you did and what’s next` }]),
    { href: "/dashboard/welcomepack/orientation", icon: <InfoIcon />, title: "How SOGP works", meta: "Days, reviews and the certificate" },
  ];
  return <>
    <div className={styles.sectionTitle}><h2>Your learning</h2></div>
    <div className={styles.panel}><ul className={styles.list}>
      {tools.map(tool => <li key={tool.title}><Link href={tool.href} className={styles.row}>
        <span className="shrink-0 text-[var(--color-community-muted)] [&>svg]:size-4" aria-hidden="true">{tool.icon}</span>
        <span className={styles.rowCopy}><span className={styles.rowTitle}>{tool.title}</span><span className={styles.rowMeta}>{tool.meta}</span></span>
        <ChevronRightIcon className={`${styles.chev} size-4`} strokeWidth={2} />
      </Link></li>)}
    </ul></div>
  </>;
}
