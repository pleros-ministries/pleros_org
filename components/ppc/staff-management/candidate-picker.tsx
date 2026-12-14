import { useId } from "react";
import { SearchIcon } from "lucide-react";

import { getAppRoleLabel } from "@/lib/app-role";

import type { StaffCandidate } from "./staff-management-model";
import type { CandidateSearch } from "./use-candidate-search";

/** The chosen account, with a way to pick someone else. */
function SelectedCandidate({
  candidate,
  onClear,
}: {
  candidate: StaffCandidate;
  onClear: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-sm border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 text-xs">
      <div className="min-w-0">
        <p className="truncate font-medium text-zinc-900">{candidate.name}</p>
        <p className="truncate text-[11px] text-zinc-500">
          {candidate.email} · currently {getAppRoleLabel(candidate.role)}
        </p>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="shrink-0 text-[11px] font-medium text-zinc-500 underline hover:text-zinc-800"
      >
        Change
      </button>
    </div>
  );
}

function CandidateResults({
  searching,
  candidates,
  onSelect,
}: {
  searching: boolean;
  candidates: StaffCandidate[];
  onSelect: (candidate: StaffCandidate) => void;
}) {
  if (searching) {
    return <p className="px-3 py-2 text-[11px] text-zinc-400">Searching…</p>;
  }

  if (candidates.length === 0) {
    return (
      <p className="px-3 py-2 text-[11px] text-zinc-400">
        No matching accounts. Make sure they&apos;ve already signed up.
      </p>
    );
  }

  return candidates.map((candidate) => (
    <button
      key={candidate.id}
      type="button"
      onClick={() => onSelect(candidate)}
      className="flex w-full flex-col items-start gap-0.5 border-b border-zinc-100 px-3 py-2 text-left last:border-b-0 hover:bg-zinc-50"
    >
      <span className="text-xs font-medium text-zinc-900">{candidate.name}</span>
      <span className="text-[11px] text-zinc-500">
        {candidate.email} · currently {getAppRoleLabel(candidate.role)}
      </span>
    </button>
  ));
}

/** The "Name or email" field: search for an account, or show the one chosen. */
export function CandidateField({ search }: { search: CandidateSearch }) {
  const inputId = useId();
  // Only the caption is the label: results and "Change" sit outside it, so a screen reader doesn't read
  // their names as part of the field's (14 December 2026).
  return (
    <div className="grid gap-1">
      <label htmlFor={inputId} className="text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-500">
        Name or email
      </label>
      {search.selected ? (
        <SelectedCandidate candidate={search.selected} onClear={search.clear} />
      ) : (
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            id={inputId}
            type="text"
            value={search.query}
            onChange={(event) => search.setQuery(event.target.value)}
            placeholder="Search by name or email…"
            className="h-8 w-full rounded-sm border border-zinc-300 pl-8 pr-2.5 text-xs outline-none focus:border-zinc-700"
          />
          {search.query.trim() ? (
            <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-sm border border-zinc-200 bg-white shadow-sm">
              <CandidateResults
                searching={search.searching}
                candidates={search.candidates}
                onSelect={search.select}
              />
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
