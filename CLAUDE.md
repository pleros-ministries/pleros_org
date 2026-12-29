# Working on Pleros

This file is loaded by every Claude session in this repo. Keep it short: the detail lives in the files it points to.

## Read first

1. **`DESIGN.md`:** the design system, with the dashboard and the public site kept separate. Follow it for every screen.
2. **`docs/handover/2026-10-20-full-handover.md`:** the full context. It covers:
   - how the user works;
   - the product model;
   - the Pastor's decisions;
   - the illustration pipeline (Codex prompts in `docs/handover/codex-prompts/`);
   - performance and privacy guarantees;
   - migrations;
   - every significant fix.

   Read it at the start of any new piece of work.
3. **`AGENTS.md`:** the detailed product rules for each feature (auth, groups as oversight, reports, reminders, community). It's long; search it for the area you're touching.
4. **`docs/ai_scratchpad.md`:** older pattern-level lessons.

@DESIGN.md

## Non-negotiables

- **Ship each piece through a pull request.** `main` is protected: direct pushes are rejected, and a PR needs `build-and-test` to pass before it can merge (auto-merge is off). Conventional commit subjects (`feat:`, `fix:`, `style:`, `copy:`, `docs:`, `perf:`), a short body explaining why, and the Co-Authored-By line. Stage only your own paths; another session may be editing the same checkout.
- **Work in this checkout.** For small changes, branch from `main` here; don't create a separate git worktree (user, 24 November).
- **Always commit `docs/ai_scratchpad.md`** when it has changes, even ones an earlier session left (user, 24 November).
- **No production flags.** Build the behaviour on main and delete the old path in the same change.
- **Migrations:**
  - write the SQL by hand;
  - show it to the user and apply only after an explicit yes;
  - apply with psql inside a transaction and record the sha256 in `drizzle.__drizzle_migrations`;
  - add the journal entry and the schema in the same change (handover §8).
- **The local database is production.**
  - `.env`'s `DATABASE_URL` is Railway's public URL (`DATABASE_PUBLIC_URL` on the Postgres service). Neon is only the read-only fallback since 25 November (`NEON_DATABASE_URL`); never read or write it as if it were live.
  - Read freely, but never create real invitations, moves, messages, reports or toggles to test.
  - Revert anything you change.
- **Next.js 16.3 with Cache Components.**
  - Any page reading the session, params or searchParams needs `export const instant = false;`.
  - Read `node_modules/next/dist/docs/` before changing framework behaviour.
- **Before committing:**
  - always run `npx tsc --noEmit -p .`, since one type error fails the Railway build (production moved from Vercel to Railway on 25 November; see `docs/handover/2026-11-25-railway-migration.md`);
  - run lint before every push and fix what it reports (`npx eslint --cache --cache-location node_modules/.cache/eslint --cache-strategy content`, about 30s; user, 3 December), so CI never fails on lint;
  - don't run the full test or build suites unless asked;
  - run a focused vitest file for new pure logic.
  - component tests use Testing Library: start the file with `// @vitest-environment happy-dom` (jest-dom matchers are loaded in `vitest.setup.ts`); pin a component's behaviour with tests before refactoring it (example: `components/dashboard/library/library-course.test.tsx`).
- **Check the UI visually** at 375px with the in-app browser. Use the `/preview/**` pages when you can't sign in. Say plainly what you couldn't verify.
- **Mockups first** for big new structures (`/preview/dashboard-v3/<name>`, sample data, labelled). Build the real thing only after the user approves.
- **Optimistic updates** for anything a person saves: show it at once, roll back with a message.
- **Keep the docs current.**
  - Design corrections go in `DESIGN.md`.
  - Feature rules go in `AGENTS.md`.
  - Lasting preferences go here.
  - Major history goes in a new dated handover under `docs/handover/`.

## Cloud sessions

A session running in Claude's cloud (`CLAUDE_CODE_REMOTE=true`) works from a fresh clone. `scripts/cloud-setup.sh` installs the packages and sets CI's placeholder values when it starts.

- **There is no live database, sign-in or `.env`.** Never ask for production values or add them to the environment: anyone using it can read them.
- **Good for:** code, copy and design; type checks, lint, focused tests and builds; `/preview/**` pages; pull requests.
- **Leave for the user's Mac:** applying migrations (write the SQL and say it still needs applying), anything read from live data, signed-in checks, the church's Drive, meeting recordings and the Codex illustration pipeline.
- **Paths starting `~/`** in the docs are on the user's Mac, and so are Claude's saved notes. Lasting preferences belong in this file.
- **Commit and push before finishing.** Work that isn't pushed can be lost with the session.

## The user's standing preferences

- **Style:** Sen headings over Be Vietnam Pro body text; weight 500 at most (no bold); sentence case; UK English; calm, mobile-first.
- **Colour:** never light or mint green; no violet for Meetings.
- **Wording:**
  - "members", not "disciples";
  - "Leads your group", not "discipler";
  - no FCC branding inside the app;
  - "oversight structure", never "church structure";
  - people's full names in lists and rows, never a first name alone (user, 2 December).
- **Privacy:**
  - never tell members their leader can read their quiz answers or written work;
  - notification text carries names and counts only.
- **Notifications:** no push notifications or reminders in the web app; they arrive with the mobile app. The bell and emails stay (user, 14 December 2026).
- **Search:** names only, never email; deduped; full matches first.
- **Layout:**
  - one level of nesting at most;
  - group things by relationship ("Groups you're under" / "Groups you lead");
  - name only what's missing;
  - let cards breathe.
- **Data:** no real member names in demo or training material, and no sample data in live screens.
- **Communication:**
  - act on clear next steps without asking;
  - send a one-line status during long work;
  - end with what's now true and what isn't verified.
