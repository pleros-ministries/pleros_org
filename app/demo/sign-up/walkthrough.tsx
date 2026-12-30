"use client";
import { useEffect, useLayoutEffect, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ListIcon, XIcon } from "lucide-react";

import { YouBottomBar } from "@/components/dashboard/shell/you-bottom-bar";
import { RootHeader } from "@/components/dashboard/v3/primitives";
import { SignupWritesProvider, type SignupWrites } from "@/components/sogp/signup-writes";

import demo from "../demo.module.css";
import { demoSend, demoSignupHref, SIGNUP_SAMPLE, SIGNUP_STEPS, stepHref, type SignupStep } from "./steps";
import styles from "./walkthrough.module.css";

const REAL_SITE = "That opens on the real site, not the demo";

/**
 * The frame round each sign-up screen: the demo bar, the step list, and
 * nothing saved. Links that are part of sign-up move the demo on; the rest say
 * where they'd go.
 */
export function SignupWalkthrough({ step, dashboard, children }: { step: SignupStep; dashboard: boolean; children: ReactNode }) {
  const router = useRouter();
  const [listing, setListing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const at = SIGNUP_STEPS.findIndex((item) => item.key === step);

  const writes = useMemo<SignupWrites>(() => ({
    send: demoSend,
    go: (href) => router.push(demoSignupHref(href) ?? stepHref("website")),
    sample: SIGNUP_SAMPLE,
  }), [router]);

  // Someone who uses Pleros on this device would be met with "Welcome back";
  // the demo shows the website as someone new sees it, then puts that back.
  useLayoutEffect(() => {
    const { dataset } = document.documentElement;
    const { websiteViewer, dashboardCardClosed } = dataset;
    delete dataset.websiteViewer;
    delete dataset.dashboardCardClosed;
    return () => {
      if (websiteViewer) dataset.websiteViewer = websiteViewer;
      if (dashboardCardClosed) dataset.dashboardCardClosed = dashboardCardClosed;
    };
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [step]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2600);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!listing) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setListing(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listing]);

  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    const target = event.target instanceof Element ? event.target : null;
    // Closing the homepage card is remembered on the device, so it stays open here.
    if (target?.closest('section[aria-label="Your dashboard"] button[aria-label="Close"]')) {
      event.preventDefault();
      event.stopPropagation();
      setNotice("Closing the card works on the real site, not the demo");
      return;
    }
    const anchor = target?.closest<HTMLAnchorElement>("a[href]");
    // The top bar's Dashboard button opens its own reasons for someone new.
    if (!anchor || anchor.id === "site-dashboard-link") return;
    const href = anchor.getAttribute("href") ?? "";
    if (href.startsWith("#")) return;
    event.preventDefault();
    event.stopPropagation();
    const next = demoSignupHref(href);
    if (next) router.push(next); else setNotice(REAL_SITE);
  }

  return <SignupWritesProvider value={writes}>
    <div className={demo.top}>
      <div className={demo.bar}>
        <span className={demo.label}>Demo · {at + 1} of {SIGNUP_STEPS.length} · {SIGNUP_STEPS[at]!.title}</span>
        <button type="button" className={demo.barButton} onClick={() => setListing(true)}><ListIcon className="size-3.5" strokeWidth={2.2} aria-hidden="true" />All steps</button>
      </div>
      {dashboard ? <RootHeader active="you" onMenu={() => setNotice(REAL_SITE)} onNotifications={() => setNotice(REAL_SITE)} onTab={() => setNotice(REAL_SITE)} /> : null}
    </div>
    {notice ? <p className={demo.notice} role="status">{notice}</p> : null}
    {/* A fresh form each time, however they came back to it. */}
    <div key={step} onClickCapture={onClickCapture} className={dashboard ? demo.page : styles.site}>
      {dashboard ? <><div className={demo.content}>{children}</div><YouBottomBar learningHref="/dashboard/sogp" current="/dashboard/welcomepack" /></> : children}
    </div>
    {listing ? <div className={demo.backdrop} onClick={(event) => { if (event.target === event.currentTarget) setListing(false); }}>
      <div className={demo.sheet} role="dialog" aria-modal="true" aria-labelledby="signup-steps-title">
        <div className={demo.sheetHead}>
          <h2 id="signup-steps-title">Signing up, step by step</h2>
          <button type="button" className={demo.close} onClick={() => setListing(false)} aria-label="Close"><XIcon className="size-4" strokeWidth={2.2} /></button>
        </div>
        <span className={demo.ask}>Everything is filled in with a sample person. Nothing is saved or sent.</span>
        <ol className={demo.steps}>
          {SIGNUP_STEPS.map((item, index) => <li key={item.key}>
            <Link href={stepHref(item.key)} className={styles.step} aria-current={item.key === step ? "step" : undefined} onClick={() => setListing(false)}>
              <span className={demo.no}>{index + 1}</span><span>{item.title}</span>{item.key === step ? <span className={demo.where}>You’re here</span> : null}
            </Link>
          </li>)}
          <li><Link href="/demo/sogp" className={styles.step}><span className={demo.no}>{SIGNUP_STEPS.length + 1}</span><span>Inside the dashboard</span></Link></li>
        </ol>
      </div>
    </div> : null}
  </SignupWritesProvider>;
}
