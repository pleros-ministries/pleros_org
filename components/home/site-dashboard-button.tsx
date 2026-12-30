"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckIcon, XIcon } from "lucide-react";

import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { websiteViewer } from "@/lib/website-viewer";

const bodyFont = "font-(family-name:--font-be-vietnam-pro)";

const reasons = [
  "A teaching to listen to each day",
  "Bible reading and Prayer Watch in one place",
  "A group and a leader to grow with",
];

/**
 * The top bar's way into the dashboard, on every public page. Someone who has
 * used their dashboard on this device goes straight in; anyone else first sees
 * why to have one. `signedIn` skips the check where the page already knows.
 */
export function SiteDashboardButton({ signedIn = false }: { signedIn?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* 36px to look at, 44px to tap. */}
      <Link
        id="site-dashboard-link"
        href="/dashboard"
        prefetch={false}
        onClick={(event) => {
          // A new tab or window is theirs to open.
          if (signedIn || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || websiteViewer() === "member") return;
          event.preventDefault();
          setOpen(true);
        }}
        className={`${bodyFont} relative inline-flex h-9 shrink-0 items-center rounded-full bg-[var(--color-brand-lime)] px-4 text-[0.8125rem] font-medium text-[var(--color-brand-blue)] transition-opacity duration-150 after:absolute after:-inset-1 hover:text-[var(--color-brand-blue)] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
      >
        Dashboard
      </Link>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="site-font-theme gap-0 rounded-t-[20px] border-0 bg-white p-0 md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:w-[27rem] md:rounded-[20px] md:data-open:-translate-x-1/2 md:data-open:-translate-y-1/2 md:data-closed:-translate-x-1/2 md:data-closed:-translate-y-1/2"
        >
          <div className="grid gap-5 px-6 pt-5 pb-7">
            <div className="flex items-start justify-between gap-4">
              <SheetTitle className="font-(family-name:--font-sen) pt-1.5 text-[1.5rem] leading-[1.15] font-medium tracking-[-0.03em] text-[var(--color-brand-blue)]">
                Your dashboard is where you grow
              </SheetTitle>
              <SheetClose
                render={<button type="button" aria-label="Close" className="-mr-2 grid size-11 shrink-0 cursor-pointer place-items-center text-[#4b5565]" />}
              >
                <XIcon className="size-5" aria-hidden="true" />
              </SheetClose>
            </div>
            <ul className={`${bodyFont} grid gap-3 text-[0.9375rem] leading-[1.45] text-[#28324d]`}>
              {reasons.map((reason) => (
                <li key={reason} className="flex items-center gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#dfe7fb] text-[#2056d6]">
                    <CheckIcon className="size-3.5" aria-hidden="true" />
                  </span>
                  {reason}
                </li>
              ))}
            </ul>
            <div className="grid gap-1 pt-1">
              <Link href="/sogp/enrol" onClick={() => setOpen(false)} className={`${bodyFont} inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[var(--color-brand-blue)] px-6 text-[0.875rem] font-medium text-white hover:text-white focus-visible:text-white`}>
                Create your free dashboard
              </Link>
              {/* The dashboard sends anyone not signed in to the login page. */}
              <Link href="/dashboard" prefetch={false} onClick={() => setOpen(false)} className={`${bodyFont} inline-flex min-h-11 items-center justify-center text-[0.875rem] font-medium text-[var(--color-brand-blue)]`}>
                I already have one, log in
              </Link>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
