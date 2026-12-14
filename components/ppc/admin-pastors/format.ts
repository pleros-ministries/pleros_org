import type { SogpEnrolleeForAssignment } from "@/lib/db/queries/pastor-followups";

export function relativeTime(iso: string | null): string {
  if (!iso) return "Never";
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.round(hr / 24)}d ago`;
}

export function latestOf(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

/** The plural "s" for a count: "" for one, "s" otherwise. */
export function pluralS(count: number): string {
  return count === 1 ? "" : "s";
}

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export type EnrolleeFilters = {
  search: string;
  onlyUnassigned: boolean;
  whatsappOnly: boolean;
};

function matchesQuery(item: SogpEnrolleeForAssignment, query: string): boolean {
  if (!query) return true;
  return (
    item.name.toLowerCase().includes(query) ||
    item.email.toLowerCase().includes(query) ||
    item.phone.includes(query)
  );
}

/** Enrollees matching the search (name, email or phone) and the two toggles. */
export function filterEnrollees(
  enrollees: SogpEnrolleeForAssignment[],
  { search, onlyUnassigned, whatsappOnly }: EnrolleeFilters,
): SogpEnrolleeForAssignment[] {
  const query = search.trim().toLowerCase();
  return enrollees.filter((item) => {
    if (onlyUnassigned && item.pastorUserId) return false;
    if (whatsappOnly && !item.whatsappConsent) return false;
    return matchesQuery(item, query);
  });
}
