"use client";

import Link from "next/link";
import { BellIcon, MenuIcon, PlayIcon, XIcon } from "lucide-react";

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
              <PhonePeek />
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
 * A phone showing the dashboard, cut off at the card's foot: a teaching each
 * day, and a group to grow with. Drawn, not a screenshot, so it stays sharp. It
 * looks tappable, so it goes where the button beside it goes; the button is the
 * one keyboards and screen readers get.
 */
function PhonePeek() {
  return (
    <div aria-hidden="true" className="flex h-[22.375rem] justify-center overflow-hidden px-5 pt-1 md:h-[24.25rem] md:pt-9">
      <Link
        href="/sogp/enrol"
        tabIndex={-1}
        prefetch={false}
        className={`${bodyFont} block h-[34rem] w-[16.5rem] shrink-0 rounded-[2.5rem] bg-[#0d1226] p-[0.4375rem] text-[#141b34] shadow-[0_18px_40px_rgba(1,21,133,0.22)] hover:text-[#141b34]`}
      >
        <span className="block h-full overflow-hidden rounded-[2.0625rem] bg-[#fbfaf7]">
          <span className="block bg-[#051480] text-white">
            <span className="relative flex h-7 items-center justify-between px-5 text-[0.625rem] font-medium">
              9:41
              <span className="absolute top-1.5 left-1/2 h-[1.125rem] w-[4.25rem] -translate-x-1/2 rounded-full bg-[#0d1226]" />
              <span className="h-2 w-4 rounded-[3px] border border-white/70 p-px"><span className="block h-full w-3/4 rounded-[1px] bg-white" /></span>
            </span>
            <span className="flex h-9 items-center justify-between px-3.5">
              <MenuIcon className="size-4" />
              <span className={`${headingFont} flex gap-4 text-[0.75rem] font-medium`}>
                <span className="relative">You<span className="absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-[var(--color-brand-lime)]" /></span>
                <span className="text-white/65">Community</span>
              </span>
              <BellIcon className="size-4" />
            </span>
          </span>
          <span className="block rounded-b-[1.125rem] bg-[#e1eefb] px-3.5 pt-3 pb-3.5">
            <span className={`${headingFont} block text-[1rem] leading-[1.3] font-medium tracking-[-0.02em]`}>Welcome</span>
            <span className="block text-[0.6875rem] leading-[1.45] text-[#3a4768]">It’s another day in God’s purpose</span>
          </span>
          <span className="grid gap-2.5 p-3">
            <span className="grid min-h-[8.75rem] content-between gap-2 rounded-[0.875rem] bg-[#2056d6] bg-[url(/assets/dashboard/learning-card/my-learning-background-v5.webp)] bg-cover bg-right-bottom p-3 text-white">
              <span className="justify-self-start rounded-full bg-white/16 px-2 text-[0.625rem] leading-[1.125rem] font-medium text-[#eef4ff]">Today’s teaching</span>
              <span className="grid gap-0.5">
                <span className={`${headingFont} text-[1rem] leading-[1.25] font-medium text-balance tracking-[-0.02em]`}>God’s Purpose: Why We Exist</span>
                <span className="text-[0.6875rem] text-[#eef4ff]">Level 1 · Foundations</span>
              </span>
              <span className="inline-flex h-7 items-center gap-1 justify-self-start rounded-[0.5rem] bg-white px-2.5 text-[0.6875rem] font-medium text-[#2056d6]">
                Listen <PlayIcon className="size-2.5 fill-current" strokeWidth={0} />
              </span>
            </span>
            <span className="flex items-center gap-2.5 rounded-[0.875rem] bg-white p-2.5 shadow-[0_0_0_1px_rgba(20,27,52,0.06)]">
              <span className="size-9 shrink-0 rounded-[0.625rem] bg-cover bg-center bg-[url(/assets/dashboard/community-groups/leading-icon-96.webp)]" />
              <span className="grid">
                <span className="text-[0.75rem] font-medium">Your group</span>
                <span className="text-[0.6875rem] text-[#51608f]">People to grow with</span>
              </span>
            </span>
          </span>
        </span>
      </Link>
    </div>
  );
}
