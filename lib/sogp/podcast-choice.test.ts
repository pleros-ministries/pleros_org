import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { beforeEach, expect, it, vi } from "vitest";

import * as schema from "@/lib/db/schema";

/** The podcast sheet's save against a real, in-memory PostgreSQL with migration 0088 applied. */
const runtime = vi.hoisted(() => ({ db: null as unknown as { transaction: (run: (tx: unknown) => Promise<unknown>) => Promise<unknown> } }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: new Proxy({}, { get: (_, key) => (runtime.db as never)[key] }) }));
vi.mock("@/lib/db/transaction", () => ({ transactionDb: { transaction: (run: (tx: unknown) => Promise<unknown>) => runtime.db.transaction(run) } }));
vi.mock("@/lib/db/queries/sogp-learning-gate", () => ({ sogpLearningSchemaReady: () => true, sogpLearningWritesEnabled: () => true, requireSogpLearningWrites: () => undefined }));
vi.mock("@/lib/sogp/daily-date", () => ({ lagosToday: () => "2026-12-28" }));
vi.mock("@/lib/anchor-rss", () => ({ fetchAnchorEpisodes: async () => [["new", "Mon, 28 Dec 2026 05:00:00 GMT"], ["before", "Sat, 26 Dec 2026 05:00:00 GMT"], ["a", "Thu, 01 Jan 2026 05:00:00 GMT"], ["b", "Fri, 02 Jan 2026 05:00:00 GMT"], ["c", "Sat, 03 Jan 2026 05:00:00 GMT"]].map(([guid, pubDate]) => ({ guid, pubDate, title: guid })) }));

import { chooseOwnSogpPath, getOwnSogpLearning, saveOwnPodcastChoice, saveOwnSogpPlayback, setOwnSogpListened } from "@/lib/db/queries/sogp-learning";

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
  await client.exec(await readFile("drizzle/0088_podcast_follow_new.sql", "utf8"));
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
