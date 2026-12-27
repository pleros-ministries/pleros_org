import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { beforeEach, expect, it, vi } from "vitest";

import * as schema from "@/lib/db/schema";

/** The Video series sheet's save against a real, in-memory PostgreSQL with migration 0090 applied over production's checks. */
const runtime = vi.hoisted(() => ({ db: null as unknown as { transaction: (run: (tx: unknown) => Promise<unknown>) => Promise<unknown> } }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: new Proxy({}, { get: (_, key) => (runtime.db as never)[key] }) }));
vi.mock("@/lib/db/transaction", () => ({ transactionDb: { transaction: (run: (tx: unknown) => Promise<unknown>) => runtime.db.transaction(run) } }));
vi.mock("@/lib/db/queries/sogp-learning-gate", () => ({ sogpLearningSchemaReady: () => true, sogpLearningWritesEnabled: () => true, requireSogpLearningWrites: () => undefined }));
vi.mock("@/lib/sogp/daily-date", () => ({ lagosToday: () => "2026-12-28" }));
vi.mock("@/lib/anchor-rss", () => ({ fetchAnchorEpisodes: async () => [{ guid: "a", pubDate: "Thu, 01 Jan 2026 05:00:00 GMT", title: "a" }] }));

import { chooseOwnSogpPath, getOwnSogpLearning, saveOwnPodcastChoice, saveOwnVideoChoice, setOwnSogpListened } from "@/lib/db/queries/sogp-learning";
import { VIDEO_SERIES } from "./video-series";

const [foundations, second] = VIDEO_SERIES as [typeof VIDEO_SERIES[number], typeof VIDEO_SERIES[number]];
const guids = (series: typeof foundations) => series.videos.map(video => video.guid);
let client: PGlite;

beforeEach(async () => {
  client = new PGlite();
  await client.exec(`create table users(id text primary key);
    create table sogp_enrollments(id serial primary key,user_id text,status text not null);
    create table podcast_episode_progress(id serial primary key,user_id text,episode_guid text not null,listened_at timestamptz not null default now(),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(user_id,episode_guid));
    create table sogp_learning_preferences(user_id text primary key,path text not null,episodes_per_day integer not null,has_podcast_plan boolean not null default false,revision integer not null default 1,doctrinal_level integer,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
      constraint sogp_learning_preferences_path_check check (path in ('traditional','podcast_one','podcast_two','doctrinal')),
      constraint sogp_learning_preferences_pace_check check (episodes_per_day in (1,2) and (path='traditional' or (path in ('podcast_one','doctrinal') and episodes_per_day=1) or (path='podcast_two' and episodes_per_day=2))));
    create table learning_tour_progress(user_id text primary key,path text,constraint learning_tour_progress_path_check check (path is null or path in ('sogp','podcast','doctrinal')));
    create table sogp_learning_plan_items(user_id text not null,source text not null,position integer not null,episode_guid text not null,primary key(user_id,source,position),unique(user_id,episode_guid));
    create table sogp_episode_playback(user_id text not null,episode_guid text not null,position_seconds double precision not null,revision integer not null default 1,updated_at timestamptz not null default now(),primary key(user_id,episode_guid));
    insert into users values('u'),('old');insert into sogp_enrollments(user_id,status) values('u','active'),('old','active');
    insert into sogp_learning_preferences(user_id,path,episodes_per_day,has_podcast_plan) values('old','podcast_one',1,true),('two','podcast_two',2,true),('sogp','traditional',1,false),('gone','doctrinal',1,true);
    insert into learning_tour_progress values('a',null),('b','sogp'),('c','podcast'),('d','doctrinal');
    insert into sogp_learning_plan_items values('old','queue',0,'a');`);
  await client.exec(await readFile("drizzle/0088_podcast_follow_new.sql", "utf8"));
  await client.exec(await readFile("drizzle/0089_hear_again.sql", "utf8"));
  await client.exec(await readFile("drizzle/0090_video_series_path.sql", "utf8"));
  runtime.db = drizzle(client, { schema }) as never;
});

it("keeps everyone's saved path, and still refuses what was never allowed", async () => {
  expect((await client.query("select count(*)::int as n from sogp_learning_preferences")).rows).toEqual([{ n: 4 }]);
  await client.exec("insert into learning_tour_progress values('e','video')");
  await expect(client.exec("insert into learning_tour_progress values('f','other')")).rejects.toThrow("path_check");
  await expect(client.exec("insert into sogp_learning_preferences(user_id,path,episodes_per_day) values('x','podcast_one',2)")).rejects.toThrow("pace_check");
  await expect(client.exec("insert into sogp_learning_preferences(user_id,path,episodes_per_day) values('x','video',3)")).rejects.toThrow("pace_check");
  await expect(client.exec("insert into sogp_learning_preferences(user_id,path,episodes_per_day) values('x','other',1)")).rejects.toThrow("check");
});

it("saves the series in the order chosen, one or two a day, and ticks a video", async () => {
  const state = await saveOwnVideoChoice("u", { expectedRevision: 0, pace: 2, series: [second.id, "foundations"] });
  expect(state).toMatchObject({ path: "video", plan: { episodesPerDay: 2, episodeGuids: [...guids(second), ...guids(foundations)] } });
  const first = guids(second)[0]!;
  expect((await setOwnSogpListened("u", { episodeGuid: first, listened: true, expectedRevision: state.revision })).progress.listenedEpisodeGuids).toEqual([first]);
  await expect(setOwnSogpListened("u", { episodeGuid: "video:foundations:nope", listened: true, expectedRevision: state.revision + 1 })).rejects.toThrow("not in your learning plan");
});

it("keeps what was heard and watched when moving between paths", async () => {
  await setOwnSogpListened("old", { episodeGuid: "a", listened: true, expectedRevision: 1 });
  let state = await saveOwnVideoChoice("old", { expectedRevision: 2, pace: 1, series: ["foundations"] });
  const first = guids(foundations)[0]!;
  state = await setOwnSogpListened("old", { episodeGuid: first, listened: true, expectedRevision: state.revision });
  // Choosing again leaves out what's been watched.
  state = await saveOwnVideoChoice("old", { expectedRevision: state.revision, pace: 2, series: ["foundations"] });
  expect(state.plan!.episodeGuids).toEqual(guids(foundations).slice(1));
  state = await saveOwnPodcastChoice("old", { expectedRevision: state.revision, followNew: true, pace: 1, episodeGuids: null });
  expect(state.path).toBe("podcast_one");
  await chooseOwnSogpPath("old", { path: "traditional", expectedRevision: state.revision, episodeGuids: [] });
  expect([...(await getOwnSogpLearning("old"))!.progress.listenedEpisodeGuids].sort()).toEqual(["a", first].sort());
});

it("refuses no series, unknown ones, a wrong pace, a stale page and a series already finished", async () => {
  const save = (input: object) => saveOwnVideoChoice("u", { expectedRevision: 0, pace: 1, series: ["foundations"], ...input });
  await expect(save({ series: [] })).rejects.toThrow();
  await expect(save({ series: ["nope"] })).rejects.toThrow("no longer available");
  await expect(save({ pace: 3 })).rejects.toThrow();
  await expect(save({ expectedRevision: 9 })).rejects.toThrow("another tab");
  for (const guid of guids(foundations)) await client.query("insert into podcast_episode_progress(user_id,episode_guid) values('u',$1)", [guid]);
  await expect(save({})).rejects.toThrow("watched all of those");
});
