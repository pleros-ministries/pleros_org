import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

/** The title strip at the top of a bordered report section. */
export function SectionHeader({ title, description }: { title: string; description: ReactNode }) {
  return (
    <div className="border-b border-zinc-100 px-4 py-3">
      <h3 className="ppc-heading text-sm font-semibold text-zinc-900">{title}</h3>
      <p className="mt-0.5 text-xs text-zinc-500">{description}</p>
    </div>
  );
}

/** A padded white panel with a heading and its content under it. */
export function ChartPanel({ title, bodyClassName = "mt-3", children }: { title: ReactNode; bodyClassName?: string; children: ReactNode }) {
  return (
    <section className="rounded-sm border border-zinc-200 bg-white p-4">
      <h3 className="ppc-heading text-sm font-semibold text-zinc-900">{title}</h3>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/** One row in a list of things that open a roster. */
export function RosterListButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs hover:bg-zinc-50"
    >
      <span>{children}</span>
      <ChevronRight className="size-3.5 text-zinc-400" />
    </button>
  );
}

/** A query's loading and error lines. */
export function QueryStatus({
  isLoading,
  error,
  loadingText,
  errorText,
}: {
  isLoading: boolean;
  error: unknown;
  loadingText: string;
  errorText: string;
}) {
  return (
    <>
      {isLoading ? <p className="text-xs text-zinc-500">{loadingText}</p> : null}
      {error ? <p className="text-xs text-rose-700">{errorText}</p> : null}
    </>
  );
}
