"use client";

import { useEffect, useState } from "react";

import { searchStaffCandidatesAction } from "@/app/ppc/_actions/staff-invite-actions";

import type { StaffCandidate } from "./staff-management-model";

const SEARCH_DELAY_MS = 250;

/** Searches accounts by name or email after a short pause, until one is chosen. */
export function useCandidateSearch() {
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState<StaffCandidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<StaffCandidate | null>(null);

  useEffect(() => {
    if (selected || !query.trim()) {
      setCandidates([]);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const results = await searchStaffCandidatesAction(query);
        if (!cancelled) setCandidates(results);
      } catch {
        if (!cancelled) setCandidates([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, SEARCH_DELAY_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, selected]);

  const select = (candidate: StaffCandidate) => {
    setSelected(candidate);
    setQuery(`${candidate.name} <${candidate.email}>`);
    setCandidates([]);
  };

  const clear = () => {
    setSelected(null);
    setQuery("");
    setCandidates([]);
  };

  return { query, setQuery, candidates, searching, selected, select, clear };
}

export type CandidateSearch = ReturnType<typeof useCandidateSearch>;
