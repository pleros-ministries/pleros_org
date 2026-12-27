import { readFile } from "node:fs/promises";
import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type * as Schema from "@/lib/db/schema";

/**
 * Hearing a finished series again, through the real saves on a disposable PostgreSQL (the learning
 * rehearsal socket). Skipped unless PLEROS_LEARNING_REHEARSAL_ROOT names one.
 */
const runtime = vi.hoisted(() => ({ db: null as unknown as NodePgDatabase<typeof Schema>, pool: null as unknown as { end(): Promise<void> } }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/anchor-rss", () => ({ fetchAnchorEpisodes: async () => ["a", "b", "c"].map(guid => ({ guid, title: guid, pubDate: "2026-01-01" })) }));
vi.mock("@/lib/db", async () => {
  const root = process.env.PLEROS_LEARNING_REHEARSAL_ROOT;
  if (!root?.startsWith("/tmp/pleros-rehearsal.")) throw new Error("Use only the disposable learning rehearsal socket.");
  const pg = await import(/* @vite-ignore */ `${root}/runtime/node_modules/pg/lib/index.js`);
  const pool = new (pg.Pool ?? pg.default.Pool)({ host: `${root}/socket`, port: 55439, user: "pleros_test", database: "pleros_learning" });
  const { drizzle } = await import("drizzle-orm/node-postgres");
  runtime.pool = pool; runtime.db = drizzle(pool, { schema: await import("@/lib/db/schema") });
  return { db: runtime.db };
});
vi.mock("@/lib/db/transaction", () => ({ transactionDb: { transaction: (fn: Parameters<typeof runtime.db.transaction>[0]) => runtime.db.transaction(fn) } }));

describe.skipIf(!process.env.PLEROS_LEARNING_REHEARSAL_ROOT)("hearing a series again, real PostgreSQL", () => {
  let learning: typeof import("@/lib/db/queries/sogp-learning");
  const rows = async (query: ReturnType<typeof sql>) => (await runtime.db.execute(query)).rows;
  beforeAll(async () => {
    vi.stubEnv("DASHBOARD_SOGP_LEARNING_V3_SCHEMA", "1"); vi.stubEnv("DASHBOARD_SOGP_LEARNING_V3", "1");
    await import("@/lib/db");
    learning = await import("@/lib/db/queries/sogp-learning");
    await runtime.db.execute(sql`drop schema public cascade`); await runtime.db.execute(sql`create schema public`);
    await runtime.db.execute(sql`
      create table users(id text primary key);
      create table sogp_enrollments(id serial primary key,user_id text references users(id),status text not null);
      create table podcast_episode_progress(id serial primary key,user_id text references users(id),episode_guid text not null,listened_at timestamptz not null default now(),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(user_id,episode_guid));
      insert into users values('u');
      insert into sogp_enrollments(user_id,status) values('u','enrolled');
      insert into podcast_episode_progress(user_id,episode_guid,listened_at) values('u','a','2026-11-01T12:00:00Z'),('u','b','2026-11-02T12:00:00Z');
    `);
    for (const file of ["0055_sogp_learning_v3", "0079_doctrinal_journey_path", "0083_doctrinal_level", "0088_podcast_follow_new", "0089_hear_again"]) await runtime.db.execute(sql.raw(await readFile(`drizzle/${file}.sql`, "utf8")));
    await runtime.db.execute(sql`insert into sogp_episode_playback(user_id,episode_guid,position_seconds,revision) values('u','a',880,3)`);
  });
  afterAll(async () => { vi.unstubAllEnvs(); await runtime.pool?.end(); });

  it("queues, ticks, unticks and drops it, and never touches the first listen", async () => {
    const save = (input: object) => learning.saveOwnPodcastChoice("u", { followNew: false, pace: 1, ...input });
    // Without asking for it again, a heard series is still refused.
    await expect(save({ expectedRevision: 0, episodeGuids: ["a", "b"] })).rejects.toThrow("You’ve heard all of those");

    let state = await save({ expectedRevision: 0, episodeGuids: ["a", "b", "c"], hearAgain: ["a", "b"] });
    expect(state.plan?.episodeGuids).toEqual(["a", "b", "c"]);
    expect(state.progress).toMatchObject({ listenedEpisodeGuids: [], hearingAgain: ["a", "b"] });
    // It starts from the top.
    expect(state.progress.playbackPositions).toEqual([{ episodeGuid: "a", positionSeconds: 0, revision: 4 }]);

    state = await learning.setOwnSogpListened("u", { episodeGuid: "a", listened: true, expectedRevision: state.revision });
    expect(state.progress).toMatchObject({ listenedEpisodeGuids: ["a"], hearingAgain: ["b"] });
    expect(await rows(sql`select count(*)::int as n from podcast_listens where user_id='u' and episode_guid='a'`)).toEqual([{ n: 2 }]);

    state = await learning.setOwnSogpListened("u", { episodeGuid: "a", listened: false, expectedRevision: state.revision });
    expect(state.progress.hearingAgain).toEqual(["a", "b"]);
    state = await learning.setOwnSogpListened("u", { episodeGuid: "a", listened: true, expectedRevision: state.revision });

    // A new pace keeps what's still waiting.
    state = await save({ expectedRevision: state.revision, pace: 2 });
    expect(state.plan?.episodeGuids).toEqual(["b", "c"]);
    expect(state.progress.hearingAgain).toEqual(["b"]);

    // Dropping it: both read as heard again.
    state = await save({ expectedRevision: state.revision, episodeGuids: ["c"] });
    expect(state.progress.hearingAgain).toBeUndefined();
    expect([...state.progress.listenedEpisodeGuids].sort()).toEqual(["a", "b"]);
    expect(await rows(sql`select episode_guid as g, to_char(listened_at at time zone 'UTC','YYYY-MM-DD') as d from podcast_episode_progress order by g`)).toEqual([{ g: "a", d: "2026-11-01" }, { g: "b", d: "2026-11-02" }]);

    // A third time round waits again, though it was heard again before.
    state = await save({ expectedRevision: state.revision, episodeGuids: ["a"], hearAgain: ["a"] });
    expect(state.progress.hearingAgain).toEqual(["a"]);
    expect(await learning.getOwnSogpLearning("u")).toEqual(state);
  });
});
