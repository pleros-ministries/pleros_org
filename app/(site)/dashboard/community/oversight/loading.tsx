import styles from "@/components/community/discipleship/discipleship-group.module.css";
import { OversightHeader } from "@/components/dashboard/church/oversight-nav";

function Bar({ className }: { className: string }) {
  return <div className={`${className} animate-pulse rounded-md bg-[rgba(6,16,86,0.07)]`} aria-hidden="true" />;
}

/**
 * Switching Oversight's tabs (user, 2 December 2026): the heading and tabs stay
 * put, the tab tapped lights at once, and rows hold the place while the reports load.
 */
export default function OversightLoading() {
  return <div className={styles.page} aria-busy="true" aria-label="Loading">
    <OversightHeader sub="Loading…" />
    <div className="grid grid-cols-3 gap-px overflow-hidden rounded-[10px] border border-[var(--dashboard-panel-edge,#e2e5ea)] bg-white p-3">
      {[0, 1, 2].map(i => <div key={i} className="grid gap-2 px-2"><Bar className="h-3 w-16" /><Bar className="h-5 w-10" /></div>)}
    </div>
    <div className="grid overflow-hidden rounded-[10px] border border-[var(--dashboard-panel-edge,#e2e5ea)] bg-white">
      {[0, 1, 2, 3, 4].map(i => <div key={i} className="flex items-center gap-3 border-t border-(--color-line) px-3.5 py-3 first:border-t-0">
        <Bar className="size-9 shrink-0 rounded-full" />
        <div className="grid flex-1 gap-1.5"><Bar className="h-3.5 w-2/3" /><Bar className="h-3 w-1/3" /></div>
      </div>)}
    </div>
  </div>;
}
