import type { GroupOversightData, GroupOversightPerson } from "@/lib/db/queries/group-oversight";

/** Paths, wording and grouping shared by Oversight's Structure, Reports and Updates views. */

export const OVERSIGHT_PATH = "/dashboard/community/oversight";
export const OVERSIGHT_REPORTS_PATH = `${OVERSIGHT_PATH}/reports`;
export const OTHER_GROUPS_PATH = `${OVERSIGHT_PATH}/other-groups`;
export const OTHER_REPORTS_PATH = `${OVERSIGHT_PATH}/reports/other-groups`;
export const AMBER = "#a15c12";

export const plural = (n: number, word: string) => `${n} ${n === 1 ? word : word === "person" ? "people" : `${word}s`}`;
export const first = (name: string) => name.split(" ")[0] || name;
export const reportHref = (userId: string, day?: string) => `/dashboard/church/${encodeURIComponent(userId)}${day ? `?day=${day}` : ""}`;
export const withUnder = (path: string, under: string | null | undefined, extra = "") => {
  const query = [under ? `under=${encodeURIComponent(under)}` : "", extra].filter(Boolean).join("&");
  return query ? `${path}?${query}` : path;
};
export const reported = (person: GroupOversightPerson) => Object.values(person.statuses ?? {}).some(status => status !== "missing");
export const missingFirst = (a: GroupOversightPerson, b: GroupOversightPerson) => Number(reported(a)) - Number(reported(b)) || a.name.localeCompare(b.name);
export const otherGroupsTitle = (data: GroupOversightData) => data.role === "pastor" ? "Every other group" : "Other groups in your branches";
export const acrossTitle = (data: GroupOversightData) => data.role === "pastor" ? "Across Pleros" : "Across your branches";

export type ViewGroup = { id: number; name: string; leaderId: string | null; leaderName: string | null; members: GroupOversightPerson[] };
type Membership = GroupOversightPerson["memberships"][number];

/** A group opens on Structure as its own view: its leader's tree, scoped to it. */
export const groupHref = (group: ViewGroup) => withUnder(OVERSIGHT_PATH, group.leaderId, `group=${group.id}`);

/** Groups the kept memberships point at, each with its members, by leader then name. */
function collectGroups(people: GroupOversightPerson[], keep: (item: Membership) => boolean) {
  const map = new Map<number, ViewGroup>();
  for (const person of people) for (const item of person.memberships) {
    if (!keep(item)) continue;
    const group = map.get(item.groupId) ?? { id: item.groupId, name: item.groupName ?? "Group", leaderId: item.overseerId, leaderName: item.overseerName, members: [] };
    if (!group.members.includes(person)) group.members.push(person);
    map.set(item.groupId, group);
  }
  return [...map.values()].sort((a, b) => (a.leaderName ?? "").localeCompare(b.leaderName ?? "") || a.name.localeCompare(b.name));
}

/** The focus person's groups, the groups their members lead, and (Pastor and branch pastors) every other group in view. */
export function groupsOf(data: GroupOversightData) {
  // Someone in several groups (multi-group membership, 29 October) appears in each of them, and counts once in totals.
  const inTree = data.people.filter(person => person.depth != null);
  const directIds = new Set(inTree.filter(person => person.memberships.some(item => item.depth === 1)).map(person => person.userId));
  const own: ViewGroup[] = data.groups.map(group => ({ id: group.id, name: group.name, leaderId: data.under?.userId ?? null, leaderName: null,
    members: inTree.filter(person => person.memberships.some(item => item.groupId === group.id && item.depth === 1)) }));
  const under = collectGroups(inTree, item => directIds.has(item.overseerId));
  // The wider view: groups whose leader isn't a member of a group in view; deeper ones open through "Their groups".
  const inView = new Set(data.people.filter(person => person.memberships.length).map(person => person.userId));
  const other = collectGroups(data.people.filter(person => person.depth == null), item => !inView.has(item.overseerId));
  return { own, under, other };
}

/** Groups side by side under the person who leads them, in the order they came. */
export function byLeader(groups: ViewGroup[]) {
  return [...groups.reduce((map, group) => {
    const key = group.leaderId ?? `group-${group.id}`;
    map.set(key, [...(map.get(key) ?? []), group]);
    return map;
  }, new Map<string, ViewGroup[]>()).values()];
}

/** "Also in …" for someone who sits in other groups too, so a leader knows they're shared. */
export function alsoIn(person: GroupOversightPerson, groupId: number) {
  const others = [...new Set(person.memberships.filter(item => item.groupId !== groupId).map(item => item.groupName ?? "another group"))];
  return others.length ? `Also in ${others.length > 1 ? `${others.length} other groups` : others[0]}` : null;
}

const REPORT_PARTS = [["devotional", "Devotion"], ["ministry", "Ministry"], ["meetings", "Meetings"]] as const;

/** The day's report in a few words: only what's missing is named. Nil counts as in. */
export function reportSummary(person: GroupOversightPerson) {
  const missing = REPORT_PARTS.filter(([key]) => person.statuses?.[key] === "missing").map(([, label]) => label);
  const label = !missing.length ? "All in" : missing.length === REPORT_PARTS.length ? "Not reported"
    : `${missing.map((name, index) => index ? name.toLowerCase() : name).join(", ")} missing`;
  return { ok: !missing.length, label };
}

/** The line under Oversight's heading: whose groups and how many people. */
export function headerSub(data: GroupOversightData) {
  const people = data.people.length;
  return data.role === "leader" || data.under
    ? `${plural(data.groups.length, "group")} ${data.under ? `${first(data.under.name)} leads` : "you lead"} · ${plural(people, "person")} in all`
    : `${data.scopeLabel} · ${plural(people, "person")}`;
}

const dayChipFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" });
export const dayChip = (day: string, index: number) => index === 0 ? "Today" : index === 1 ? "Yesterday"
  : dayChipFormat.format(new Date(`${day}T00:00:00Z`)).replace(",", "");
