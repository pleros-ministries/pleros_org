import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";

/** The standalone preview's own navigation; the live dashboard shell carries it otherwise. */
export function PreviewNav() {
  return (
    <nav
      aria-label="SOGP dashboard navigation"
      className="sticky top-[var(--dashboard-topbar-offset,0px)] z-30 border-b border-[var(--color-brand-blue)] bg-[var(--color-brand-blue)] shadow-sm"
    >
      <div className="site-shell-page sogp-shell-page flex min-h-12 items-center justify-between gap-4">
        <Link
          href="/preview/dashboard"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-sm px-1 text-xs font-medium text-white/85 transition-colors duration-150 hover:text-white focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:scale-[0.98]"
        >
          <ArrowLeftIcon className="size-3.5" strokeWidth={2} /> Dashboard
        </Link>
        <span className="text-[0.7rem] font-medium uppercase tracking-[0.14em] text-[var(--color-brand-lime)]">
          SOGP
        </span>
      </div>
    </nav>
  );
}
