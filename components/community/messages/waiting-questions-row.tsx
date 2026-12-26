import Link from "next/link";
import { ChevronRightIcon, MessageCircleQuestionIcon } from "lucide-react";

import rows from "@/components/dashboard/v3/home-rows.module.css";
import { groupQuestionsHref, type OwnWaitingQuestions } from "@/lib/community/oversight-updates";

/**
 * Members' questions waiting for this leader's answer, as one row above the chats (user, 26 December 2026;
 * mockup /preview/dashboard-v3/inbox-questions). One group opens straight to its questions, several open
 * Questions waiting. Gone when nothing is waiting.
 */
export function WaitingQuestionsRow({ own }: { own: OwnWaitingQuestions[] }) {
  if (!own.length) return null;
  const total = own.reduce((sum, group) => sum + group.waiting, 0);
  const href = own.length === 1 ? groupQuestionsHref(own[0]!.groupId) : "/dashboard/community/oversight/questions";
  return <div className={rows.row}>
    <div className={rows.main}>
      <span className={rows.tile} style={{ background: "#e1f1ff", color: "#1877c9" }} aria-hidden="true"><MessageCircleQuestionIcon strokeWidth={2} /></span>
      <Link href={href} prefetch={false} className={rows.words}>
        <b>Questions from your members</b>
        <span className={rows.lineWithChip}><em className={rows.chip}><i aria-hidden="true" />{total} to answer</em>{own.length === 1 ? own[0]!.groupName : `${own.length} groups`}</span>
      </Link>
      <Link href={href} prefetch={false} className={rows.control} data-kind="go" aria-label="Open questions from your members"><i><ChevronRightIcon strokeWidth={2.4} /></i></Link>
    </div>
  </div>;
}
