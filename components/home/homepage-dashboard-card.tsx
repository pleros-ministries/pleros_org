"use client";

import Link from "next/link";
import { PlayIcon, XIcon } from "lucide-react";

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
                text="Your free dashboard gives you a teaching each day and a community to help you on your journey."
              >
                <Link href="/sogp/enrol" className={primary}>Create your dashboard</Link>
                {/* The dashboard sends anyone not signed in to the login page. */}
                <Link href="/dashboard" prefetch={false} className={`${bodyFont} inline-flex min-h-11 items-center text-[0.875rem] font-medium text-[var(--color-brand-blue)]`}>
                  Log in
                </Link>
              </CardWords>
              <TeachingPeek />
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

/**
 * The blue teaching card from the dashboard, shown as a glimpse. It looks
 * tappable, so it goes where the button beside it goes; the button is the one
 * keyboards and screen readers get.
 */
function TeachingPeek() {
  return (
    <div aria-hidden="true" className="px-5 pb-5 md:py-8 md:pr-14 md:pl-4">
      <Link
        href="/sogp/enrol"
        tabIndex={-1}
        prefetch={false}
        className={`${bodyFont} grid min-h-[12rem] content-between gap-3 rounded-[16px] bg-[#2056d6] bg-[url(/assets/dashboard/learning-card/my-learning-background-v5.webp)] bg-cover bg-right-bottom p-5 text-white shadow-[0_12px_28px_rgba(32,86,214,0.18)] hover:text-white md:ml-auto md:min-h-[14rem] md:w-full md:max-w-[25rem]`}
      >
        <span className="justify-self-start rounded-full bg-white/16 px-2.5 text-[0.75rem] leading-[1.375rem] font-medium text-[#eef4ff]">Today’s teaching</span>
        <span className="grid gap-1">
          <span className={`${headingFont} text-balance text-[1.375rem] leading-[1.25] font-medium tracking-[-0.02em] md:text-[1.5rem]`}>God’s Purpose: Why We Exist</span>
          <span className="text-[0.875rem] leading-[1.375rem] text-[#eef4ff]">Level 1 · Foundations</span>
        </span>
        <span className="inline-flex h-[2.375rem] items-center gap-1.5 justify-self-start rounded-[10px] bg-white px-3.5 text-[0.875rem] font-medium text-[#2056d6]">
          Listen <PlayIcon className="size-3.5 fill-current" strokeWidth={0} />
        </span>
      </Link>
    </div>
  );
}
