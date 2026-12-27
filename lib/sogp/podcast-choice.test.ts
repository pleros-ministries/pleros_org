import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { beforeEach, expect, it, vi } from "vitest";

import * as schema from "@/lib/db/schema";

/** The podcast sheet's save against a real, in-memory PostgreSQL with migrations 0088 and 0089 applied. */
const runtime = vi.hoisted(() => ({ db: null as unknown as { transaction: (run: (tx: unknown) => Promise<unknown>) => Promise<unknown> } }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: new Proxy({}, { get: (_, key) => (runtime.db as never)[key] }) }));
vi.mock("@/lib/db/transaction", () => ({ transactionDb: { transaction: (run: (tx: unknown) => Promise<unknown>) => runtime.db.transaction(run) } }));
vi.mock("@/lib/db/queries/sogp-learning-gate", () => ({ sogpLearningSchemaReady: () => true, sogpLearningWritesEnabled: () => true, requireSogpLearningWrites: () => undefined }));
vi.mock("@/lib/sogp/daily-date", () => ({ lagosToday: () => "2026-12-28" }));
vi.mock("@/lib/anchor-rss", () => ({ fetchAnchorEpisodes: async () => [["new", "Mon, 28 Dec 2026 05:00:00 GMT"], ["before", "Sat, 26 Dec 2026 05:00:00 GMT"], ["a", "Thu, 01 Jan 2026 05:00:00 GMT"], ["b", "Fri, 02 Jan 2026 05:00:00 GMT"], ["c", "Sat, 03 Jan 2026 05:00:00 GMT"]].map(([guid, pubDate]) => ({ guid, pubDate, title: guid })) }));

import { chooseOwnSogpPath, getOwnSogpLearning, saveOwnPodcastChoice, saveOwnSogpPlayback, setOwnSogpListened } from "@/lib/db/queries/sogp-learning";

let query: (text: string) => Promise<unknown[]>;
beforeEach(async () => {
  const client = new PGlite();
  await client.exec(`create table users(id text primary key);
    create table sogp_enrollments(id serial primary key,user_id text,status text not null);
    create table podcast_episode_progress(id serial primary key,user_id text,episode_guid text not null,listened_at timestamptz not null default now(),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(user_id,episode_guid));
    create table sogp_learning_preferences(user_id text primary key,path text not null,episodes_per_day integer not null,has_podcast_plan boolean not null default false,revision integer not null default 1,doctrinal_level integer,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
      constraint pace check (episodes_per_day in (1,2) and (path='traditional' or (path in ('podcast_one','doctrinal') and episodes_per_day=1) or (path='podcast_two' and episodes_per_day=2))));
    create table sogp_learning_plan_items(user_id text not null,source text not null,position integer not null,episode_guid text not null,primary key(user_id,source,position),unique(user_id,episode_guid));
    create table sogp_episode_playback(user_id text not null,episode_guid text not null,position_seconds double precision not null,revision integer not null default 1,updated_at timestamptz not null default now(),primary key(user_id,episode_guid));
    insert into users values('u'),('old');insert into sogp_enrollments(user_id,status) values('u','active'),('old','active');
    insert into sogp_learning_preferences(user_id,path,episodes_per_day,has_podcast_plan) values('old','podcast_one',1,true);
    insert into sogp_learning_plan_items values('old','queue',0,'a'),('old','queue',1,'b');`);
  for (const file of ["0088_podcast_follow_new", "0089_hear_again"]) await client.exec(await readFile(`drizzle/${file}.sql`, "utf8"));
  query = async text => (await client.query(text)).rows;
  runtime.db = drizzle(client, { schema }) as never;
});

it("leaves saved plans as they were, and lets a series be changed without losing what was heard", async () => {
  expect(await getOwnSogpLearning("old")).toMatchObject({ path: "podcast_one", followsNewSince: null, plan: { episodeGuids: ["a", "b"] } });
  await setOwnSogpListened("old", { episodeGuid: "a", listened: true, expectedRevision: 1 });
  expect(await saveOwnPodcastChoice("old", { expectedRevision: 2, followNew: false, pace: 1, episodeGuids: ["c", "a"] })).toMatchObject({ followsNewSince: null, plan: { episodeGuids: ["c"], historyEpisodeGuids: ["a"] } });
  expect(await getOwnSogpLearning("old")).toMatchObject({ revision: 3, plan: { episodeGuids: ["c"], historyEpisodeGuids: ["a"] } });
});

it("adds new episodes and a faster pace without touching the saved episodes", async () => {
  expect(await saveOwnPodcastChoice("old", { expectedRevision: 1, followNew: true, pace: 2 })).toMatchObject({ path: "podcast_two", followsNewSince: "2026-12-28", plan: { episodesPerDay: 2, episodeGuids: ["a", "b"] } });
});

it("follows new episodes alone: only ones out since can be ticked or saved part-way", async () => {
  expect(await saveOwnPodcastChoice("u", { expectedRevision: 0, followNew: true, pace: 2, episodeGuids: null })).toMatchObject({ path: "podcast_one", plan: null, followsNewSince: "2026-12-28" });
  await saveOwnSogpPlayback("u", { episodeGuid: "new", positionSeconds: 30, expectedPlaybackRevision: 0 });
  await expect(saveOwnSogpPlayback("u", { episodeGuid: "before", positionSeconds: 30, expectedPlaybackRevision: 0 })).rejects.toThrow("not in your learning plan");
  expect((await setOwnSogpListened("u", { episodeGuid: "new", listened: true, expectedRevision: 1 })).progress.listenedEpisodeGuids).toEqual(["new"]);
  await expect(setOwnSogpListened("u", { episodeGuid: "before", listened: true, expectedRevision: 2 })).rejects.toThrow("not in your learning plan");
  // Moving to the Doctrinal path keeps the choice for coming back, but the new episodes stop.
  await chooseOwnSogpPath("u", { path: "traditional", expectedRevision: 2, episodeGuids: [] });
  await expect(setOwnSogpListened("u", { episodeGuid: "new", listened: false, expectedRevision: 3 })).rejects.toThrow("not in your learning plan");
});

it("refuses nothing at all, episodes already heard, unknown ones and a stale page", async () => {
  const save = (input: object) => saveOwnPodcastChoice("old", { expectedRevision: 1, followNew: false, pace: 1, ...input });
  await expect(save({ episodeGuids: null })).rejects.toThrow("new episodes, past ones, or both");
  await expect(save({ episodeGuids: ["nope"] })).rejects.toThrow("not available");
  await expect(save({ expectedRevision: 9, episodeGuids: ["c"] })).rejects.toThrow("another tab");
  await setOwnSogpListened("old", { episodeGuid: "a", listened: true, expectedRevision: 1 });
  await expect(save({ expectedRevision: 2, episodeGuids: ["a"] })).rejects.toThrow("heard all of those");
});

it("hears a finished series again from the top, and never touches the first listen", async () => {
  await query("insert into podcast_episode_progress(user_id,episode_guid,listened_at) values('u','a','2026-11-01T12:00:00Z'),('u','b','2026-11-02T12:00:00Z')");
  await query("insert into sogp_episode_playback(user_id,episode_guid,position_seconds,revision) values('u','a',880,3)");
  const save = (input: object) => saveOwnPodcastChoice("u", { followNew: false, pace: 1, ...input });
  const tick = (episodeGuid: string, listened: boolean, expectedRevision: number) => setOwnSogpListened("u", { episodeGuid, listened, expectedRevision });

  let state = await save({ expectedRevision: 0, episodeGuids: ["a", "b", "c"], hearAgain: ["a", "b"] });
  expect(state.plan?.episodeGuids).toEqual(["a", "b", "c"]);
  expect(state.progress).toMatchObject({ listenedEpisodeGuids: [], hearingAgain: ["a", "b"], playbackPositions: [{ episodeGuid: "a", positionSeconds: 0, revision: 4 }] });

  state = await tick("a", true, state.revision);
  expect(state.progress).toMatchObject({ listenedEpisodeGuids: ["a"], hearingAgain: ["b"] });
  // Both listens show for their own days.
  expect(await query("select count(*)::int as n from podcast_listens where user_id='u' and episode_guid='a'")).toEqual([{ n: 2 }]);
  state = await tick("a", false, state.revision);
  expect(state.progress.hearingAgain).toEqual(["a", "b"]);
  state = await tick("a", true, state.revision);

  // A new pace keeps what's still waiting; dropping it leaves both finished, on their first days.
  state = await save({ expectedRevision: state.revision, pace: 2 });
  expect(state.plan?.episodeGuids).toEqual(["b", "c"]);
  expect(state.progress.hearingAgain).toEqual(["b"]);
  state = await save({ expectedRevision: state.revision, episodeGuids: ["c"] });
  expect(state.progress.hearingAgain).toBeUndefined();
  expect([...state.progress.listenedEpisodeGuids].sort()).toEqual(["a", "b"]);
  expect(await query("select episode_guid as g, to_char(listened_at at time zone 'UTC','YYYY-MM-DD') as d from podcast_episode_progress where user_id='u' order by g")).toEqual([{ g: "a", d: "2026-11-01" }, { g: "b", d: "2026-11-02" }]);

  // A third time round waits again, though it was heard again before.
  state = await save({ expectedRevision: state.revision, episodeGuids: ["a"], hearAgain: ["a"] });
  expect(state.progress.hearingAgain).toEqual(["a"]);
  expect(await getOwnSogpLearning("u")).toEqual(state);
});
