"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRightIcon, ScrollTextIcon } from "lucide-react";

import { saveReportCardViewAction } from "@/app/(site)/dashboard/community/_actions/report-card-actions";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import type { ReportCardPrompt } from "@/lib/community/report-card";
import { HISTORY_PATH, periodSlug, rangeLabel } from "@/lib/community/report-history";

import { ReportSheet, sheetStyles } from "../report-sheet";
import { CardFace } from "./report-card";
import styles from "./report-card.module.css";

/**
 * Last week's report card on You Home (Pastor, 29 December 2026: nobody will go and look for it). It pops
 * up once; closed, it waits as a row until it's opened.
 */
export function HomeReportCard({ card }: { card: ReportCardPrompt }) {
  const [popup, setPopup] = useState(card.popup);
  const href = `${HISTORY_PATH}/${periodSlug(card)}`;
  // Best effort: a failed save only means it pops up once more.
  const close = () => { setPopup(false); saveReportCardViewAction(card.from, false).catch(() => undefined); };
  return <>
    <div className={`${rows.row} ${styles.homeRow}`}>
      <Link href={href} prefetch={false} className={rows.main}>
        <span className={rows.tile} aria-hidden="true"><ScrollTextIcon strokeWidth={2} /></span>
        <span className={rows.words}><b>Your report card is ready</b><span>{rangeLabel(card.from, card.to)}</span></span>
        <span className={rows.control} data-kind="go" aria-hidden="true"><i><ChevronRightIcon strokeWidth={2.4} /></i></span>
      </Link>
    </div>
    {popup ? <ReportSheet title="Your week is in" onClose={close} footer={() => <Link href={href} prefetch={false} className={sheetStyles.primary} onClick={close}>See your report card</Link>}>
      {() => <CardFace {...card} alone />}
    </ReportSheet> : null}
  </>;
}
