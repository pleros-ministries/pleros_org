# Handover: the Homes and the Library, 10–11 December 2026

What changed on You Home, Community Home and Library over two days of the Pastor's reviews, and what's still open. Design rules are in `DESIGN.md`; product rules in `AGENTS.md`. This note is the history.

## How the Homes got here

1. **10 December:** the Pastor found the numbered-list Home "soulless", so both Homes became illustrated cards (PRs 103, 104).
2. **11 December, first review** (recording "11 Dec - Pastor on dashboard.mp4" in the Drive folder "Pleros work notes"): no cards on the Homes. A welcome, a calendar, then each task in its own box, acting in place: the three Prayer Watches ticked under Prayer Watch, Bible reading ticked, Hearing the word, the assessment, sharing, online ministry, evangelism, discipleship, meetings and the natural assignment, all separate. Community Home the same. Built as boxes (106), then online ministry and group updates (107, migration 0085), then light rows after Mobbin references from Insight Timer and Tiimo (108).
3. **11 December, same day:** a tick to mark Hearing the word heard, and the watches side by side (110); the share pop-up in the dashboard's fonts (111).
4. **11 December, second review** (Hex meeting "Pleros dasboard - 11 dec"): numbers back, one to nine in his order, under Devotion, Ministry and Natural assignment; Online ministry apart from Evangelism with Share and Report; "Assessment" by name; more contrast and life; a past day opening a page of its own. Mocked up (113, two number styles); the user chose the number in a solid tile, built in 114.

## The Library

The Pastor asked for all our resources in one place. Mocked up (109), then built (112): the Welcome Pack first in its original envelope art, the Pleros Perfecting Course (PPC 1 to 3 from the person's own course, each teaching tickable with the lesson page's Mark listened save), Advanced PPC (PPC 5) marked Coming soon, the ten discipleship foundation videos, and the other video series. The podcast card left Library.

## Still open

- **The past-day page** from the mockup: tapping an earlier day opens that day on its own, read only, with Edit this day while it can still change. Home still folds a day open in place.
- **Podcast progress in Library:** the Pastor wants people to see what they've listened to, podcasts included; the podcast card was taken out, so this would come back as a progress row.
- **More life on the calendar:** the rings are a first step; the Pastor may want more.
- **Drive thumbnails** for the foundation videos sometimes fail in bursts. A failed one retries once, then shows a grey tile. Keeping copies in the app would end this.
- **Art:** Codex hit its usage limit until 16 December and agy hit its quota, so no new illustration was made.

## Where things are

- Home logic: `lib/dashboard/home-tasks.ts` (the order, groups, numbers), `lib/dashboard/home.ts` (today's teaching; catching up stays on the first teaching not yet both heard and answered).
- Home rows: `components/dashboard/v3/home-tasks.tsx` and `home-rows.module.css`, shared with Community Home (`components/community/catch-up-list.tsx`) and Library.
- Library: `components/dashboard/library/library-home.tsx`, logic in `lib/dashboard/library.ts`, preview `/preview/dashboard-v3/library`.
- Mockups: `/preview/dashboard-v3/home-numbered` (current), `home-rows` and `community-rows` (the light-row design).
