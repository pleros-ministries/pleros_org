import "server-only";
import { and, asc, eq, gte, inArray, sql } from "drizzle-orm";
import { fetchAnchorEpisodes } from "@/lib/anchor-rss";
import { CommunityError } from "@/lib/community/errors";
import { createPodcastPlan, editPodcastPlan, replacePodcastPlan, switchPodcastPace, type PodcastLearningPlan, type PodcastLearningProgress, type PodcastPace } from "@/lib/sogp/podcast-plan";
import { followingSince } from "@/lib/sogp/podcast-follow";
import { lagosToday } from "@/lib/sogp/daily-date";
import { videoPlan } from "@/lib/sogp/video-series";
import { SOGP_TRACK_COUNT } from "@/lib/sogp/curriculum";
import { isLessonKey, isPodcastGuid, isPodcastPath, isVideoKey, learningGuid, learningPath, learningPosition, learningRequest, learningRevision, planPace, type SogpLearningPath } from "@/lib/sogp/learning-input";
import { withSogpLearningLock, bumpSogpLearningRevision, type LearningTx } from "@/lib/db/sogp-learning-lock";
import * as s from "@/lib/db/schema";
import { requireSogpLearningWrites, sogpLearningSchemaReady } from "./sogp-learning-gate";

export type SogpLearningState = {
  path: SogpLearningPath;
  revision: number;
  plan: PodcastLearningPlan | null;
  /** The Lagos day they began following new podcast episodes; null or absent when they don't. */
  followsNewSince?: string | null;
  /** `listenedEpisodeGuids` leaves out what's waiting to be heard again; `hearingAgain` holds those. */
  progress: { listenedEpisodeGuids: string[]; hearingAgain?: string[]; playbackPositions: { episodeGuid: string; positionSeconds: number; revision: number }[] };
};

async function requireEnrollment(tx: LearningTx, userId: string, writing = false) {
  const rows = await tx.select({ id: s.sogpEnrollments.id, status: s.sogpEnrollments.status }).from(s.sogpEnrollments).where(eq(s.sogpEnrollments.userId,userId)).for("share");
  if (!rows.length || writing && !rows.some(row => row.status !== "withdrawn")) throw new CommunityError("An active SOGP enrolment is required for these learning settings.");
}
function domain<T>(operation: () => T): T {
  try { return operation(); } catch (error) { throw new CommunityError(error instanceof Error ? error.message : "Check your podcast plan."); }
}
function facts(state: SogpLearningState): PodcastLearningProgress {
  return { listenedEpisodeGuids: new Set(state.progress.listenedEpisodeGuids), playbackPositionSeconds: new Map(state.progress.playbackPositions.map(row => [row.episodeGuid,row.positionSeconds])) };
}

async function loadState(tx: LearningTx, userId: string): Promise<SogpLearningState> {
  // One locked transaction uses one connection; queries must not overlap.
  const preferences = await tx.select().from(s.sogpLearningPreferences).where(eq(s.sogpLearningPreferences.userId,userId)).limit(1);
  const items = await tx.select().from(s.sogpLearningPlanItems).where(eq(s.sogpLearningPlanItems.userId,userId)).orderBy(asc(s.sogpLearningPlanItems.source),asc(s.sogpLearningPlanItems.position));
  const listens = await tx.select({ episodeGuid: s.podcastEpisodeProgress.episodeGuid, listenedAt: s.podcastEpisodeProgress.listenedAt }).from(s.podcastEpisodeProgress).where(eq(s.podcastEpisodeProgress.userId,userId));
  const playback = await tx.select({ episodeGuid: s.sogpEpisodePlayback.episodeGuid, positionSeconds: s.sogpEpisodePlayback.positionSeconds, revision: s.sogpEpisodePlayback.revision }).from(s.sogpEpisodePlayback).where(eq(s.sogpEpisodePlayback.userId,userId)).orderBy(s.sogpEpisodePlayback.episodeGuid);
  const row = preferences[0], listened = new Set(listens.map(item => item.episodeGuid));
  // Legacy Undo is retained. An archived reference whose canonical mark was
  // undone returns to the waiting projection; reading does not write anything.
  const history = items.filter(item => item.source === "history").map(item => item.episodeGuid);
  const restored = history.filter(guid => !listened.has(guid));
  const episodeGuids = [...restored,...items.filter(item => item.source === "queue").map(item => item.episodeGuid)];
  // Queued to hear again (migration 0089): it waits until it's heard after it was queued. The first listen is untouched.
  const againItems = items.filter(item => item.source === "queue" && item.againSince);
  const relistens = againItems.length ? await tx.select({ episodeGuid: s.sogpEpisodeRelistens.episodeGuid, heardAt: s.sogpEpisodeRelistens.heardAt }).from(s.sogpEpisodeRelistens).where(and(eq(s.sogpEpisodeRelistens.userId,userId),inArray(s.sogpEpisodeRelistens.episodeGuid,againItems.map(item => item.episodeGuid)))) : [];
  const hearingAgain = againItems.filter(item => listened.has(item.episodeGuid)
    && ![...relistens,...listens.map(row => ({ episodeGuid: row.episodeGuid,heardAt: row.listenedAt }))].some(row => row.episodeGuid === item.episodeGuid && row.heardAt >= item.againSince!)).map(item => item.episodeGuid);
  const waitingAgain = new Set(hearingAgain);
  const again = Object.fromEntries(againItems.map(item => [item.episodeGuid,item.againSince!.toISOString()]));
  const progress = { listenedEpisodeGuids: [...listened].filter(guid => !waitingAgain.has(guid)), ...(hearingAgain.length ? { hearingAgain } : {}), playbackPositions: playback };
  // The Personalised path was removed (user, 4 December 2026): a row still on it reads as no path
  // chosen yet, so the learner chooses again. Its listens stay; its old plan is set aside.
  if (!row || row.path === "doctrinal") return { path: "traditional", revision: 0, plan: null, progress };
  const plan = row.hasPodcastPlan ? { episodesPerDay: row.episodesPerDay as PodcastPace, episodeGuids, historyEpisodeGuids: history.filter(guid => listened.has(guid)), ...(againItems.length ? { again } : {}) } : null;
  return { path: row.path, revision: row.revision, plan, followsNewSince: row.followsNewSince, progress };
}

/** No automatic insert, inferred podcast choice or staff read bypass. */
export async function getOwnSogpLearning(userId: string): Promise<SogpLearningState | null> {
  if (!sogpLearningSchemaReady()) return null;
  return withSogpLearningLock(userId, async tx => { await requireEnrollment(tx,userId); return loadState(tx,userId); });
}
async function availableEpisodes() {
  return new Set((await fetchAnchorEpisodes()).map(episode => episode.guid));
}
/** The Lagos day an episode came out, read before the learner's lock is taken. */
async function releaseDay(episodeGuid: string) {
  if (!isPodcastGuid(episodeGuid)) return null;
  const { releasedOn } = await import("./learning-catalogue");
  const episode = (await fetchAnchorEpisodes()).find(row => row.guid === episodeGuid);
  return episode ? releasedOn(episode.pubDate) ?? null : null;
}
/** A new episode that's theirs to hear: out since they began following. */
function isFollowed(state: Pick<SogpLearningState, "path" | "followsNewSince">, released: string | null) {
  const since = followingSince(state);
  return Boolean(since && released && released >= since);
}
/** What a plan may hold: podcast episodes, and on the Personalised path Library teachings and SOGP lessons too. */
async function availableItems(guids: unknown) {
  if (Array.isArray(guids) && guids.length === 0) return new Set<string>();
  const mixed = Array.isArray(guids) && guids.some(guid => typeof guid === "string" && !isPodcastGuid(guid));
  if (!mixed) return availableEpisodes();
  const { getLearningCatalogue } = await import("./learning-catalogue");
  return new Set((await getLearningCatalogue()).map(item => item.guid));
}
/** A saved plan that isn't a Podcast plan: the Doctrinal path's own picks, or videos. */
function nonPodcastPlan(state: SogpLearningState) {
  return Boolean(state.plan && [...state.plan.episodeGuids,...state.plan.historyEpisodeGuids].some(guid => !isPodcastGuid(guid)));
}
const CHANGED = "Your learning plan changed in another tab. Reload before saving.";

async function persist(tx: LearningTx, userId: string, current: SogpLearningState, path: SogpLearningPath, plan: PodcastLearningPlan | null, expectedRevision: number, followsNewSince: string | null = current.followsNewSince ?? null) {
  if (current.revision > 0 && path === current.path && followsNewSince === (current.followsNewSince ?? null) && JSON.stringify(plan) === JSON.stringify(current.plan)) return current;
  if (expectedRevision !== current.revision) throw new CommunityError(CHANGED);
  if (plan && new Set([...plan.episodeGuids,...plan.historyEpisodeGuids]).size !== plan.episodeGuids.length + plan.historyEpisodeGuids.length) throw new CommunityError("Completed history cannot be added to the remaining queue.");
  const revision = current.revision + 1;
  // A path may be saved before its plan (user, 24 November), so the pace follows the path.
  const episodesPerDay = plan?.episodesPerDay ?? (isPodcastPath(path) ? planPace(path) : 1);
  // Levels are chosen by order now, not one at a time (PPC levels, 3 December 2026), so the old level is cleared.
  await tx.insert(s.sogpLearningPreferences).values({ userId,path,revision,hasPodcastPlan: plan !== null,episodesPerDay,doctrinalLevel: null,followsNewSince }).onConflictDoUpdate({ target: s.sogpLearningPreferences.userId, set: { path,revision,hasPodcastPlan: plan !== null,episodesPerDay,doctrinalLevel: null,followsNewSince,updatedAt: sql`now()` } });
  await tx.delete(s.sogpLearningPlanItems).where(eq(s.sogpLearningPlanItems.userId,userId));
  if (plan) {
    const rows = (["queue","history"] as const).flatMap(source => (source === "queue" ? plan.episodeGuids : plan.historyEpisodeGuids).map((episodeGuid,position) => ({ userId,source,position,episodeGuid,againSince: source === "queue" && plan.again?.[episodeGuid] ? new Date(plan.again[episodeGuid]) : null })));
    if (rows.length) await tx.insert(s.sogpLearningPlanItems).values(rows);
  }
  // Queuing something to hear again, or dropping it, changes what counts as heard.
  if (current.plan?.again || plan?.again) return loadState(tx,userId);
  return { ...current,path,revision,plan,followsNewSince };
}

export async function chooseOwnSogpPath(userId: string, value: unknown): Promise<SogpLearningState> {
  requireSogpLearningWrites();
  const input = learningRequest(value), path = learningPath(input.path), expectedRevision = learningRevision(input.expectedRevision);
  const catalogue = input.episodeGuids === undefined ? null : await availableItems(input.episodeGuids);
  return withSogpLearningLock(userId, async tx => {
    await requireEnrollment(tx,userId,true);
    const current = await loadState(tx,userId);
    let plan = current.plan;
    if (isPodcastPath(path)) {
      const pace = planPace(path);
      // A Podcast plan holds only episodes. Moving from the Doctrinal path's own picks starts
      // the plan afresh; listens are kept.
      if (plan && nonPodcastPlan(current)) plan = null;
      if (!plan) {
        // The path saves on its own first; the plan follows when it's built (user, 24 November).
        const guids = Array.isArray(input.episodeGuids) ? input.episodeGuids : [];
        if (guids.length) {
          plan = domain(() => createPodcastPlan(guids as string[],pace));
          if (plan.episodeGuids.some(guid => !catalogue?.has(guid) || !isPodcastGuid(guid))) throw new CommunityError("One of those episodes is not available. Your choice is unchanged.");
        }
      } else {
        if (input.episodeGuids !== undefined && JSON.stringify(input.episodeGuids) !== JSON.stringify(plan.episodeGuids)) throw new CommunityError("A plan already exists. Use the plan editor to change its episodes.");
        plan = domain(() => switchPodcastPace(plan!,pace,facts(current)));
      }
    }
    if (path === "traditional" && Array.isArray(input.episodeGuids)) {
      // The Doctrinal path follows the suggested order (Level 1, 2 then 3) when no teachings are
      // given, or the learner's own picks in their order (Choose your path, 3 December 2026).
      const guids = input.episodeGuids as unknown[];
      if (guids.length > SOGP_TRACK_COUNT) throw new CommunityError(`The doctrinal path holds up to ${SOGP_TRACK_COUNT} teachings.`);
      if (guids.some(guid => typeof guid !== "string" || !isLessonKey(guid) || !catalogue?.has(guid))) throw new CommunityError("One of those teachings is no longer available. Your choice is unchanged.");
      plan = guids.length ? domain(() => createPodcastPlan(guids as string[], 1)) : null;
    }
    return persist(tx,userId,current,path,plan,expectedRevision);
  });
}

/**
 * The podcast sheet's one save (user, 27 December 2026): new episodes, past ones, or both, and how
 * many past ones a day. `episodeGuids` left out keeps the saved episodes, null has none, and a list
 * replaces them; what's been heard stays in history either way. `hearAgain` names those of the list
 * already heard that they want again: those start from the top.
 */
export async function saveOwnPodcastChoice(userId: string, value: unknown): Promise<SogpLearningState> {
  requireSogpLearningWrites();
  const input = learningRequest(value), expectedRevision = learningRevision(input.expectedRevision), { followNew, pace, episodeGuids, hearAgain = [] } = input;
  if (typeof followNew !== "boolean" || (pace !== 1 && pace !== 2)) throw new CommunityError("Choose what to listen to.");
  if (episodeGuids !== undefined && episodeGuids !== null && !Array.isArray(episodeGuids)) throw new CommunityError("Choose your episodes again.");
  if (!Array.isArray(hearAgain) || hearAgain.some(guid => typeof guid !== "string")) throw new CommunityError("Choose your episodes again.");
  const available = Array.isArray(episodeGuids) ? await availableEpisodes() : null;
  return withSogpLearningLock(userId, async tx => {
    await requireEnrollment(tx,userId,true);
    const current = await loadState(tx,userId);
    // The Doctrinal path's own picks aren't a podcast plan: the episodes start afresh.
    const saved = nonPodcastPlan(current) ? null : current.plan;
    let plan: PodcastLearningPlan | null = null;
    if (episodeGuids === undefined && saved) plan = domain(() => switchPodcastPace(saved,pace,facts(current)));
    else if (Array.isArray(episodeGuids)) {
      plan = domain(() => replacePodcastPlan(saved,episodeGuids as string[],pace,facts(current),{ guids: new Set(hearAgain as string[]),now: new Date().toISOString() }));
      if (plan.episodeGuids.some(guid => !available!.has(guid))) throw new CommunityError("One of those episodes is not available. Your choice is unchanged.");
      if (!plan.episodeGuids.length) throw new CommunityError("You’ve heard all of those. Choose some others.");
    }
    if (!plan && !followNew) throw new CommunityError("Choose new episodes, past ones, or both.");
    const fromTheTop = Object.keys(plan?.again ?? {}).filter(guid => plan!.again![guid] !== current.plan?.again?.[guid]);
    const next = await persist(tx,userId,current,plan && pace === 2 ? "podcast_two" : "podcast_one",plan,expectedRevision,followNew ? followingSince(current) ?? lagosToday() : null);
    if (!fromTheTop.length) return next;
    await tx.update(s.sogpEpisodePlayback).set({ positionSeconds: 0,revision: sql`${s.sogpEpisodePlayback.revision} + 1`,updatedAt: sql`now()` }).where(and(eq(s.sogpEpisodePlayback.userId,userId),inArray(s.sogpEpisodePlayback.episodeGuid,fromTheTop)));
    return loadState(tx,userId);
  });
}

/**
 * The Video series sheet's one save (user, 27 December 2026): whole series in the order chosen, one or two
 * videos a day. What's been watched stays in history and is never queued again.
 */
export async function saveOwnVideoChoice(userId: string, value: unknown): Promise<SogpLearningState> {
  requireSogpLearningWrites();
  const input = learningRequest(value), expectedRevision = learningRevision(input.expectedRevision), { pace, series } = input;
  if (pace !== 1 && pace !== 2) throw new CommunityError("Choose how many videos a day.");
  if (!Array.isArray(series) || series.some(id => typeof id !== "string")) throw new CommunityError("Choose a video series.");
  return withSogpLearningLock(userId, async tx => {
    await requireEnrollment(tx,userId,true);
    const current = await loadState(tx,userId);
    const plan = domain(() => videoPlan(series as string[],pace,facts(current).listenedEpisodeGuids));
    // Videos watched earlier from a series no longer chosen stay in the plan's history.
    const kept = new Set([...plan.episodeGuids,...plan.historyEpisodeGuids]);
    const earlier = current.plan ? [...current.plan.historyEpisodeGuids,...current.plan.episodeGuids].filter(guid => isVideoKey(guid) && !kept.has(guid) && current.progress.listenedEpisodeGuids.includes(guid)) : [];
    return persist(tx,userId,current,"video",{ ...plan,historyEpisodeGuids: [...earlier,...plan.historyEpisodeGuids] },expectedRevision);
  });
}

export async function editOwnSogpPlan(userId: string, value: unknown): Promise<SogpLearningState> {
  requireSogpLearningWrites();
  const input = learningRequest(value), expectedRevision = learningRevision(input.expectedRevision), catalogue = await availableItems(input.episodeGuids);
  return withSogpLearningLock(userId, async tx => {
    await requireEnrollment(tx,userId,true);
    const current = await loadState(tx,userId);
    if (!current.plan) throw new CommunityError("Build your plan first.");
    if (current.path === "video") throw new CommunityError("Change your videos from Change path.");
    const plan = domain(() => editPodcastPlan(current.plan!,input.episodeGuids as string[],facts(current),catalogue));
    return persist(tx,userId,current,current.path,plan,expectedRevision);
  });
}

export async function saveOwnSogpPlayback(userId: string, value: unknown) {
  requireSogpLearningWrites();
  const input = learningRequest(value), episodeGuid = learningGuid(input.episodeGuid), positionSeconds = learningPosition(input.positionSeconds), expected = learningRevision(input.expectedPlaybackRevision);
  const released = await releaseDay(episodeGuid);
  return withSogpLearningLock(userId, async tx => {
    await requireEnrollment(tx,userId,true);
    const [item] = await tx.select({ guid: s.sogpLearningPlanItems.episodeGuid }).from(s.sogpLearningPlanItems).where(and(eq(s.sogpLearningPlanItems.userId,userId),eq(s.sogpLearningPlanItems.episodeGuid,episodeGuid))).limit(1);
    if (!item) {
      const [row] = await tx.select({ path: s.sogpLearningPreferences.path, since: s.sogpLearningPreferences.followsNewSince }).from(s.sogpLearningPreferences).where(eq(s.sogpLearningPreferences.userId,userId)).limit(1);
      if (!row || row.path === "doctrinal" || !isFollowed({ path: row.path,followsNewSince: row.since },released)) throw new CommunityError("That episode is not in your learning plan.");
    }
    const [old] = await tx.select().from(s.sogpEpisodePlayback).where(and(eq(s.sogpEpisodePlayback.userId,userId),eq(s.sogpEpisodePlayback.episodeGuid,episodeGuid))).limit(1);
    if (old?.positionSeconds === positionSeconds) return { episodeGuid,positionSeconds,revision: old.revision };
    if (expected !== (old?.revision ?? 0)) throw new CommunityError("Your saved playback changed in another tab. Reload before saving.");
    const revision = (old?.revision ?? 0) + 1;
    await tx.insert(s.sogpEpisodePlayback).values({ userId,episodeGuid,positionSeconds,revision }).onConflictDoUpdate({ target: [s.sogpEpisodePlayback.userId,s.sogpEpisodePlayback.episodeGuid],set: { positionSeconds,revision,updatedAt: sql`now()` } });
    return { episodeGuid,positionSeconds,revision };
  });
}

/** Desired state, not a toggle: retrying a saved mark cannot undo it. */
export async function setOwnSogpListened(userId: string, value: unknown): Promise<SogpLearningState> {
  requireSogpLearningWrites();
  const input = learningRequest(value), episodeGuid = learningGuid(input.episodeGuid), revision = learningRevision(input.expectedRevision);
  if (typeof input.listened !== "boolean") throw new CommunityError("Choose whether to mark this episode listened.");
  const released = await releaseDay(episodeGuid);
  return withSogpLearningLock(userId,async tx => {
    await requireEnrollment(tx,userId,true);
    const current = await loadState(tx,userId);
    const planned = current.plan ? [...current.plan.episodeGuids,...current.plan.historyEpisodeGuids].includes(episodeGuid) : false;
    if (!planned && !isFollowed(current,released)) throw new CommunityError("That episode is not in your learning plan.");
    if (current.progress.listenedEpisodeGuids.includes(episodeGuid) === input.listened) return current;
    if (revision !== current.revision) throw new CommunityError(CHANGED);
    // Heard again: kept apart, so the first listen and its day stay as they were.
    const againSince = current.plan?.again?.[episodeGuid];
    if (againSince && (input.listened ? current.progress.hearingAgain?.includes(episodeGuid) : true)) {
      const changed = input.listened ? await tx.insert(s.sogpEpisodeRelistens).values({ userId,episodeGuid,heardAt: new Date() }).returning({ id: s.sogpEpisodeRelistens.id })
        : await tx.delete(s.sogpEpisodeRelistens).where(and(eq(s.sogpEpisodeRelistens.userId,userId),eq(s.sogpEpisodeRelistens.episodeGuid,episodeGuid),gte(s.sogpEpisodeRelistens.heardAt,new Date(againSince)))).returning({ id: s.sogpEpisodeRelistens.id });
      if (changed.length) { await bumpSogpLearningRevision(tx,userId);return loadState(tx,userId); }
    }
    if (input.listened) await tx.insert(s.podcastEpisodeProgress).values({ userId,episodeGuid }).onConflictDoNothing({ target: [s.podcastEpisodeProgress.userId,s.podcastEpisodeProgress.episodeGuid] });
    else await tx.delete(s.podcastEpisodeProgress).where(and(eq(s.podcastEpisodeProgress.userId,userId),eq(s.podcastEpisodeProgress.episodeGuid,episodeGuid)));
    await bumpSogpLearningRevision(tx,userId);
    return loadState(tx,userId);
  });
}
