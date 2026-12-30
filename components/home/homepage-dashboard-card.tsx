"use client";

import Link from "next/link";
import { CheckIcon, PlayIcon, XIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { closeDashboardCard } from "@/lib/website-viewer";
import styles from "./homepage-dashboard-card.module.css";

const bodyFont = "font-(family-name:--font-be-vietnam-pro)";
const headingFont = "font-(family-name:--font-sen)";
const primary = `${bodyFont} inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--color-brand-blue)] px-6 text-[0.875rem] font-medium text-white hover:text-white focus-visible:text-white`;

/** The first thing on the homepage: the way into the dashboard. */
export function HomepageDashboardCard() {
  function close() {
    closeDashboardCard();
    // The button has gone, so hand focus to the way in that stays.
    document.getElementById("site-dashboard-link")?.focus({ preventScroll: true });
  }

  return (
    <section aria-label="Your dashboard" className={styles.fold}>
      <div>
        <div className="px-3 pt-3 sm:px-5 lg:px-16 lg:pt-6">
          <div className="relative mx-auto max-w-[68rem] overflow-hidden rounded-[16px] bg-[#e1eefb]">
            <div className={cn(styles.visitor, "md:grid md:grid-cols-[1.1fr_1fr] md:items-end")}>
              <CardWords
                title="Grow in God’s purpose, one day at a time"
                text="Your free dashboard gives you a teaching each day and a community to disciple and support you."
              >
                <Link href="/sogp/enrol" className={primary}>Create your dashboard</Link>
                {/* The dashboard sends anyone not signed in to the login page. */}
                <Link href="/dashboard" prefetch={false} className={`${bodyFont} inline-flex min-h-11 items-center text-[0.875rem] font-medium text-[var(--color-brand-blue)]`}>
                  Log in
                </Link>
              </CardWords>
              <DashboardPeek />
            </div>
            <div className={styles.member}>
              <CardWords
                title={<span className={styles.welcome}>Welcome back</span>}
                text="Visit your dashboard to continue your journey in God’s purpose."
              >
                <Link href="/dashboard" prefetch={false} className={primary}>Go to your dashboard</Link>
              </CardWords>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="absolute top-1.5 right-1.5 grid size-11 cursor-pointer place-items-center rounded-full text-[#4a5a86] transition-colors duration-150 hover:text-[var(--color-brand-blue)] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[var(--color-brand-blue)]"
            >
              <XIcon className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function CardWords({ title, text, children }: { title: React.ReactNode; text: string; children: React.ReactNode }) {
  return (
    <div className="grid justify-items-start gap-3 px-5 pt-6 pb-6 md:self-center md:px-10 md:py-10">
      <h2 className={`${headingFont} pr-7 text-[1.625rem] leading-[1.12] font-medium tracking-[-0.03em] text-[var(--color-brand-blue)] md:max-w-[19ch] md:pr-0 md:text-[2.25rem]`}>
        {title}
      </h2>
      <p className={`${bodyFont} max-w-[34ch] text-pretty text-[0.9375rem] md:max-w-[40ch] leading-[1.5] text-[#141b34]`}>{text}</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1">{children}</div>
    </div>
  );
}

const peekRows = [
  { title: "Prayer Watch", state: "done" },
  { title: "Bible reading", state: "open" },
  { title: "Hearing the word", state: "play" },
] as const;

/** A drawn glimpse of You Home, cut off at the card's foot. */
function DashboardPeek() {
  return (
    <div aria-hidden="true" className="h-[8.75rem] overflow-hidden px-5 md:h-[13.25rem] md:px-10">
      <div className="mx-auto grid max-w-[24rem] gap-2 rounded-t-[18px] bg-[#fbfaf7] p-3 shadow-[0_2px_14px_rgba(1,21,133,0.10)]">
        <p className={`${headingFont} px-1 pt-1 text-[0.875rem] font-medium text-[#141b34]`}>Today’s tasks</p>
        {peekRows.map(({ title, state }, index) => (
          <div key={title} className={cn(bodyFont, "flex items-center gap-3 rounded-[12px] p-2.5 shadow-[0_0_0_1px_rgba(20,27,52,0.05)]", state === "done" ? "bg-[#f4f6fd]" : "bg-white")}>
            <span className="grid size-8 place-items-center rounded-[9px] bg-[#e3eaff] text-[0.8125rem] font-medium text-[#2f5be0]">{index + 1}</span>
            <span className="flex-1 text-[0.8125rem] font-medium text-[#141b34]">{title}</span>
            {state === "done" ? (
              <span className="grid size-6 place-items-center rounded-full bg-[#dfe7fb] text-[#2056d6]"><CheckIcon className="size-3.5" /></span>
            ) : state === "play" ? (
              <span className="grid size-6 place-items-center rounded-full bg-[#2056d6] text-white"><PlayIcon className="size-3 fill-current" /></span>
            ) : (
              <span className="size-6 rounded-full border-[1.5px] border-[#c4cbda]" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
