# Pleros design system

The rules every Pleros screen follows. Pleros has **two separate visual systems**:

- **The dashboard:** everything a signed-in person sees under `/dashboard`.
- **The public site:** the homepage, `/sogp`, `/sogp/enrol`, auth, the partner pages and the rest of the marketing pages.

They share fonts and brand colours. They differ in density, sizing, surfaces and controls. Part 1 applies to both, part 2 is the dashboard, part 3 is the public site. When a rule here conflicts with an older note, this file wins. When the user gives new design feedback, update this file in the same change.

Related: `CLAUDE.md` (how to work here), `docs/handover/2026-10-20-full-handover.md` (history, decisions, fixes), `AGENTS.md` (product rules).

---

## 1. Shared foundations (both systems)

### Voice and copy

- **Language:** UK English and sentence case everywhere ("Groups you lead", not "Groups You Lead").
- **Tone:** calm, warm and plain. No exclamation marks, no hype, no emoji in UI.
- **Short labels:**
  - actions: "Save", "Edit", "Done", "Open", "See all";
  - states: "All in", "Not yet", "Not reported".
- **People words:**
  - "members", not "disciples" (Pastor, 20 October);
  - "leader" or "Leads your group", not "discipler", in learner copy;
  - "oversight structure", never "church structure", in learner copy;
  - no FCC branding inside the app: Pleros is not FCC's app.
- **No backend words in copy:** never "at the source", "payload", "flag" or "sync".
- **No ↗ arrows** (user, 2 December 2026): external and "open" links are plain words ("Pleros Live", "Listen on Spotify"), never a ↗ glyph or an up-right arrow icon.
- **Errors:** say what to do ("Couldn't save that. Check your connection and try again.").
- **Display headings and short intros have no full stop.**
- **Copy that must never appear:**
  - learner-facing text saying a leader can read their quiz answers or written work;
  - notification text containing message, check-in, prayer, quiz or written-answer text: names and counts only.
- **No push notifications or reminders in the web app** (user, 14 December 2026): they wait for the mobile app. No Remind buttons, reminder settings or "turn on notifications" steps. The bell stays.

### Typography

- **Sen** for headings, **Be Vietnam Pro** for body, labels, controls and status.
- **Setting a font in Tailwind 4:** write `font-(family-name:--font-sen)`. `font-[var(--font-sen)]` is read as a font weight and silently leaves the text in the body font (found on the login page and fixed everywhere, 9 December 2026).
- **Suisse Int'l** is committed under `app/fonts/suisse-intl/` but isn't the dashboard face.
- **No bold.** Font weight tops out at **500** (medium). Bare `<strong>` and `<b>` render 500 on the dashboard through a zero-specificity rule in `dashboard-shell.module.css`. The only 600 is the active You/Community dot and a few legacy PDF styles.

### Colour

- **Brand anchors** (in `app/globals.css`): `--color-brand-blue` #011585 (the public deep blue) and `--color-brand-green` #70d20b (lime, used as an accent only).
- **Never light green.** No mint, pale teal-green or seafoam on cards, illustration fields, tints or colourways. Exceptions:
  - small icon chips may use soft sage (#dcefe3 on #1f6b45);
  - the deep green ink token `--color-community-green-ink` #2c6a22 is the "done" colour for dots and text;
  - the existing semantic status pill greens stay.
- **No violet for Meetings** (Meetings is rose). The Advanced SOGP violet card is the accepted exception.
- **Amber means "needs attention"** (text #a15c12, dot #d98a1f, count badge #f7e4cd on #92400e). Don't use it decoratively.
  - **On the Homes, call it out with a chip, never a line of amber text** (user, 11 December 2026, after comparing a chip, a dot and deeper text; mockup `/preview/dashboard-v3/community-rows`): the waiting part ("2 to fill in", "3 yet to report") sits in a small soft chip (#fdf0dc, 6px corners, 20px tall, 11.5px medium #8a4b08 text, a 6px #e08a12 dot) ahead of the line, and the rest of the line stays grey. Whole lines of amber text read as yellow.
- **Reuse the tokens** in `app/globals.css`. Never create a second token system, and never redesign token names.

### Accessibility basics

- Touch targets are at least 36px on the dashboard and 44px on the public site.
- Every icon-only button has an `aria-label`.
- Decorative art is `aria-hidden`.
- Status is never colour alone: it's always a word too ("Reported", "Not yet", "Ministry missing").
- Motion honours `prefers-reduced-motion`.

---

## 2. The dashboard (`/dashboard/**`)

### Philosophy

1. **Pleros is an SOGP app, not a church super app** (Pastor, 17 October). The You area is the learner's daily SOGP journey. Church and oversight tools live in Community, and only for the people who have them.
2. **Calm, dense, mobile-first.** Design at 375px first. Information density like a good MOOC, warmth like the public site. Nothing shouts.
3. **Show only what's missing.** Name the gap, not the full checklist: "Ministry missing" beats "Devotion ✓ Ministry · missing Meetings ✓". A complete state is one quiet word ("All in").
4. **Counts and dots, not bars and pills.** A count with a small coloured dot reads calmer than a filled pill or a progress bar. Colour appears only when something needs attention.
5. **One level of nesting.** A group opens to its members, never deeper. Drilling further opens a new view ("Their groups"), with a back link.
6. **Let cards breathe.** Titles on their own line, details under them, actions last, each on its own row on phones. Never squeeze a name to "Aki…" to fit buttons beside it.
7. **Optimistic by default.** Anything a person saves shows at once and rolls back with a message if it fails.
8. **Real data only.** Never fill a design with sample names, counts or timers in live screens. Previews under `/preview/**` label themselves "Preview · sample data · nothing saved".

### Fonts and scale

- **Fonts:** headings use `--font-dashboard-heading` (Sen, via `dashboardHeadingFont` in `components/dashboard/v3/font.ts`); never use `--font-sen`, which the shell remaps. The body uses Be Vietnam Pro.
- **Sizes** (px, size/line-height):

| Use | Size |
|---|---|
| Page `h1` | 21/28 (one global rule) |
| Titles inside cards | 24/32 |
| Section headings (`sectionTitle h2`) | 15/22 |
| Body | 14/22 (content often 13.5) |
| Metadata | 13/20, list meta 12–12.5 |
| Helper text | 12 |
| Status pills | 12/18 |
| Fields | 16 (prevents iOS zoom), placeholder 14 muted |
| Controls | 13 (compact ones 12.5) |

- **Tracking:** headings −2% (`--dashboard-tracking-heading`), body −0.6%, small 0. Never hard-code px tracking.
- **Utility sizes:** inside the shell, `text-sm` is 13px and `text-xs` 12px.

### Surfaces, radii and spacing (`components/dashboard/v3/dashboard.module.css`)

- **Canvas:** the warm `--color-community-canvas` #fbfaf7 (made whiter from #f8f6f2, Pastor, 2 December 2026). Raised surfaces are white with a visible edge (`--dashboard-panel-edge` #e2e5ea).
- **Two radius tiers:**
  - 16px `--dashboard-card-radius` for illustrated and hero surfaces (learning card, group cards);
  - 10px `--dashboard-panel-radius` for data and list panels.
- **Gutter:** one 16px `--dashboard-gutter` on every page.
- **Section gap:** 32px (`--dashboard-section-gap`); inside a page, panels sit about 12–14px apart.
- **Quoted or inset surfaces** use cool #f6f7f9, never the warm canvas.

### Controls are svelte, never fat

- **Primary button:** 38px (`--dashboard-control-height`).
- **Compact inline and header actions** (Post, Send, Join, View, Done): 32px tall, 10px corners, 12.5–13px text. They're never pills.
- **Secondary buttons, chips, tabs, icon buttons and link hit areas:** 36px (`--dashboard-hit-size`).
- **Fields:** 38–42px with 16px text.
- **List rows:** about 40–48px; with an avatar, about 56–60px.
- **Never 44/48px fat controls on the dashboard.** The public site and auth keep their own sizes.
- **Segmented toggles:** a `#eceef2` track with 3px padding. The active segment is white with a 1px shadow, and the 32px segments use 13px medium text. Used for Structure/Reports/Updates and Plan the day/End of day.
- **Line tabs under a segmented toggle** (user, 26 December 2026): never stack two segmented toggles. The second level (Updates' To do/Done) is line tabs: left-aligned 13.5px medium labels on a hairline, the chosen one in ink with a 2px blue underline.
- **Chips:** `sheetStyles.chip` with `aria-pressed` and a check icon when on. Used for picking any of several (SOGP, Podcast, Other; discipleship actions).
- **Quiet links:** `styles.quiet`, blue 12.5px medium, no border. Used for "Their groups ›", "See all", "Back to …".
- **Count badges:** an 18px round badge, `inline-grid place-items-center`, `box-border`, `leading-none`, `tabular-nums`, 11px medium. That combination keeps the number centred.

### Status language

| State | Look |
|---|---|
| Done / all in | Small dot plus word, `--color-community-green-ink` |
| Missing / needs attention | Dot #d98a1f, text #a15c12 |
| Nil | Counts as in |
| Group rate | One chip, "2/3 reported" (user, 16 December 2026), the Homes' chip shape with its dot: green (#dcefe3 on #1f5a2e) when all are in, amber (#fdf0dc on #8a4b08) part-way, red (#fde4e1 on #9b2c22) when no one has |
| Strip numbers | 22px Sen, coloured only above zero |

### Layout and shell (`components/dashboard/shell/`)

- **Top bar:** 44px, deep blue `--dashboard-topbar-bg` #051480. Menu on the left, the You | Community switch centred (Sen, with a lime dot under the active one), the bell on the right. The bell's unread count is a lime badge pinned to the glyph.
- **Sidebar** (desktop): starts with a white Pleros logomark on a blue strip level with the top bar and collapses to a 72px icon rail (localStorage `pleros-sidebar-collapsed`). An area name opens the area; its chevron only folds or opens the list.
- **Drawer:** tablet and phone get one drawer with the same contents as the sidebar.
- **Grounded bottom bars** (phones and tablets), with a matching layout on desktop:
  - They never move with the page. An area's page column is at least `100lvh` tall, never `dvh` alone: on a short page measured to the smaller screen, the bar rode up when the address bar hid (user, 26 December 2026).
  - **You:** Home · Learning · Library · Partner · Profile. Library is all our resources in one place (Pastor, 11 December 2026; see Library below); the Teachings Library left the app (user, 10 December 2026).
  - **Community:** Home · Feed · Inbox · Reports, plus Oversight for leaders, the Pastor and branch pastors.
- **Area memory:** each area remembers its last page (session storage `pleros-area-positions`), and the other area is prefetched when idle.
- **Breadcrumbs** (`components/dashboard/shell/breadcrumbs.tsx`): deep pages get a breadcrumb bar under the top bar instead of a back-titled header.
  - The bar has a back arrow and one line that never wraps.
  - Area roots are left out of the trail; it ends with the current page in strong text.
  - On phones, long trails fold the middle into "…".
  - Pages give crumbs real names with `<CrumbLabel href label />`.
  - Titles and back targets for each path pattern live in `lib/dashboard/shell-navigation.ts`.
- **Scroll:** every new page opens at the top. Only the You/Community switch and browser back/forward keep their position.
- **Sticky headers** use `--dashboard-topbar-offset` (48px below `lg`, 0 on desktop).
- **Footer:** the dashboard has its own `DashboardFooter` (wordmark linking to `/`, the About links and Download Pleros). It's not the public footer. `pb-24` leaves room for the bottom bar.

### Page anatomy (how every dashboard page is built)

1. A breadcrumb (from `shell-navigation.ts`), plus `<CrumbLabel>` for dynamic names.
2. A heading block (`styles.heading`: `h1` plus a `styles.sub` line of facts such as "2 groups you lead · 11 people in all"). Tabbed areas put the segmented tabs right under it.
3. Sections, each with a `styles.sectionTitle` (`h2` on the left, a quiet link or count on the right), then a `styles.panel` holding a `styles.list` of `styles.row`s.
4. Empty states sit in the panel (`styles.panel styles.empty`) as one plain sentence saying what will appear and how ("No one in this group yet. Invite people from the group's page.").
5. A note at the bottom (`styles.note`) only when it says something the screen can't: a privacy line or a real rule, in one short sentence. Never a how-to ("Tap a group to…", "Everything saves as you go"); cut talk across the app (user, 9 December 2026). Privacy notes start with a small lock icon.

Most of these classes come from `components/community/discipleship/discipleship-group.module.css`, which is the shared dashboard vocabulary. Reuse it rather than writing new row and panel CSS.

### Building blocks to reuse

| Need | Use |
|---|---|
| Rows, lists, panels, section titles, buttons, pills, strips | `components/community/discipleship/discipleship-group.module.css` |
| Avatar with initials | `Initials` (`components/community/discipleship/shared.tsx`) |
| Illustrated group card | `GroupCard`, `leadColourways` (`components/community/community-home-v3.tsx`) |
| Group page hero and tabs | `GroupHero`, `GroupTabs`, `groupIcon()` (`components/community/groups/group-hero.tsx`) |
| Count strip | `Strip` (`components/dashboard/church/oversight-view.tsx`) or `styles.strip` |
| Lettered branch mark | `Mark` (`oversight-view.tsx`) |
| Bottom-sheet pop-up | `ReportSheet`, `Segmented`, `Stepper`, `sheetStyles` (`components/community/report/report-sheet.tsx`) |
| Oversight tabs header | `OversightHeader` (`components/dashboard/church/oversight-nav.tsx`) |
| Leaderboard preview | `LeaderboardPreview` (`components/sogp/learning/leaderboard-preview.tsx`, `dense` on Home, full on the Podcast page; always the month's one board) |
| The monthly leaderboard | `MonthlyLeaderboard` (`components/dashboard/leaderboard/monthly-leaderboard.tsx`, `/dashboard/leaderboard`): count strip, ranking, Your points, How points work, then the show-me switch and leaderboard name, both optimistic |
| The month calendar | `MonthCalendar` (`components/dashboard/month/month-calendar.tsx`; `collapsible` on Home, `legend` and `selectToday` on the month page) |
| Members’ questions waiting, above the inbox’s chats | `WaitingQuestionsRow` (`components/community/messages/waiting-questions-row.tsx`): a Homes row with the amber "2 to answer" chip, gone when nothing is waiting |
| Message someone | `MessageButton` (`bare` and `primary` let it match the buttons beside it) |
| Install the app | `GetAppButton` (tones `light`, `dark`, `quiet`) |
| Loading state | `PageSkeleton` in each tab's `loading.tsx` |

### Illustration on the dashboard

- **Two families**, both made with Codex image generation (method and prompts in the handover note, section 7):
  - **Learning card art:** no longer on Learning (27 December 2026); the files stay for the tour, the partner page and the onboarding preview. Each SOGP level had its own art, on dark saturated fields behind white text:
    - level 1: blue staircase;
    - level 2: green foundation stones (deep forest green, never mint);
    - level 3: terracotta arch;
    - level 4: plum hill and lantern.
  - **Group art:** light pastel fields behind dark text, one object per group type:
    - location: sky-blue map pin;
    - group you're in: butter field with a sprout in a pot;
    - groups you lead: three figures, in lilac and slate-blue colourways, alternated oldest first so neighbours differ;
    - public: apricot speech bubbles;
    - private: rose shelter.
- **Shared style:** soft 2.5D clay or paper-cut, visibly grainy, lit from the upper left. One compact object sits deep in the bottom-right corner, bleeding off the edge, and the rest is calm empty field so copy never overlaps the object. Never text, people, faces, crosses, Bibles, books, plants (except the sprout), stars or sparkles.
- **Three cuts per artwork:**
  - wide 3:2 for cards from 640px (`-wide-480/960.webp`);
  - compact square for phones (`-compact-320/640.webp`);
  - a centred icon for 40px list tiles (`-icon-96/192.webp`).
- **Delivery:** served with `image-set()` at 1x and 2x, from `public/assets/dashboard/community-groups/` and `public/assets/dashboard/learning-card/`.
- **No seams:** above a width threshold (measured on the container, not the window) a card switches to the 3:1 `-wide` cut on `background-size: cover`, anchored bottom-right. Work the threshold out; don't guess it. The compact 3:2 art at `auto 114%` of a card H tall, nudged 22px right, covers widths up to 1.14·H·1.5 − 22px. So Home (min 252px tall) switches at 400px, and the Learning hub (220px) at 350px. Otherwise the base colour shows as a strip where the art stops; this happened on the Learning hub at 399px, fixed 20 October.
- **Learning cards** are a third family (user, 21 October): one object per card on a light pastel field, in the same clay and grain style. Other learning itself was retired on 24 November; the family now heads the SOGP page and the learning path chooser.
  - Objects and fields: Welcome Pack a gift (sky blue), Pre-SOGP a compass (dusty mauve), SOGP a gem (coral-apricot), Advanced SOGP a mountain path (lilac), Podcast headphones (slate on the SOGP page; a brighter sky, #d4e8fc on #16406e, in the path chooser and plan builder, using `podcast-sky-tile-*`, because the slate read gloomy, user 24 November), Library cassette tapes (warm sand).
  - The art is never stretched over the card. Each card is its field colour, and the object is a snug tile (`<key>-tile-192/384.webp` in `public/assets/dashboard/learning-cards/`, cut by `scripts/cut-learning-card-tiles.py`) set at a fixed size in the bottom-right corner: 96px, 80px below 360px, 108px from 640px. Only its top and left field margin fades out, so it stays snug at every width with no seam.
  - The app's paper grain (`grain-384.webp`, cut from the approved art) lies over the whole card, so field and object read as one surface.
  - Tag and title sit top-left, one short line bottom-left, as on the group cards. Prompts: `docs/handover/codex-prompts/5`, `6` and `7`.
- **The SOGP page folded into Learning** (user, 2 December 2026): `/dashboard/sogp/school` now redirects to Learning, the Certificate row opens the readiness page, and its tools step back to Learning. Learning stays calm: no list of links at its foot, only "Change path or pace" under Your path when there is no month to show yet.
- **Both Homes list the day's tasks** (Pastor, 6 December 2026; cards on 10 December, then boxes on 11 December; supersedes the 2 December layout; mockups `/preview/dashboard-v3/home-tasks` and `community-catch-up`; `components/dashboard/v3/home-tasks.tsx`, `components/community/catch-up-list.tsx`, logic in `lib/dashboard/home-tasks.ts` and `lib/community/catch-up.ts`). The headings talk to the person (user, 9 December 2026).
  - **Both Homes are light rows** (Pastor, 11 December 2026: no cards; user, 11 December 2026: towards Insight Timer and Tiimo on Mobbin; mockups `/preview/dashboard-v3/home-rows` and `community-rows`; `components/dashboard/v3/home-tasks.tsx`, `components/community/catch-up-list.tsx`, shared `home-rows.module.css`; logic in `lib/dashboard/home-tasks.ts` and `lib/community/catch-up.ts`).
    - **A row:** white, 14px corners, a hairline shadow instead of an edge. On the left the task's number (Pastor, second review, 11 December 2026) on a 38px tinted tile, the number in its group's colour (#e3eaff on #2f5be0, #dcf0e4 on #1f7a4d, #fdecc9 on #9a5a00; user, 12 December 2026, softened from solid tiles), top-aligned with the title; the number stays once done. Then the title (14.5px) over one grey line; then one round control on the right (a 28px circle in a 40px target). Tapping the words does what the row does or opens its sheet. (Community Home's rows keep their icon tiles.)
    - **Controls:** an empty circle to tick (a watch, today's Bible reading), a solid blue play for Listen (the only solid control on the page), a plus to add (Discipleship, Meetings, Natural assignment, Evangelism's halves), an arrow to go (the quiz, Community's pages), share, and a grey chevron that folds open a row's steps. No text buttons in rows.
    - **Done:** the row takes a pale wash (#f4f6fd), its line turns a quiet slate blue (#51608f) and the control becomes a pale blue circle with a blue tick (#dfe7fb on #2056d6), softened from solid blue (user, 12 December 2026). It stays in its place; never a Done fold.
    - **Crisp colours** (user, 11 December 2026: no muddy pastels, no orange, Feed not red): devotion #e9efff on #2f5be0, ministry #e2f3ea on #1f7a4d, natural assignment #fff1d6 on #8a5300; on Community, reports blue, groups' reports violet, updates gold, feed rose, inbox sky #e1f1ff on #1877c9.
  - **You Home** (Pastor, second review, 11 December 2026; mockup `/preview/dashboard-v3/home-numbered`): "Welcome, Daniel" then "It’s another day in God’s purpose" ("You’re all done for today"), then one line with the count, no pill: "You have these tasks to complete today · 2 of 8 done" ("All 8 of today’s tasks done. Well done"; the optional Natural assignment never counts, user, 12 December 2026). The greeting and the week sit on a sky band (#e1eefb) from edge to edge, rounded 24px at its foot and running up to the top bar, for contrast (Pastor, 12 December 2026; shade chosen by the user from Mobbin's tinted-header pattern, 13 December 2026; a rounded sky panel on desktop). Then the week in a white panel on that band: each day a ring filling with how much of it was done (today from today's tasks, an earlier day from its Prayer Watch, Bible reading and teaching), today solid blue; an earlier day opens on its own page (`/dashboard/day/2026-12-08`, Pastor, second review; `components/dashboard/v3/past-day-view.tsx`, logic in `lib/dashboard/past-day.ts`, preview `/preview/dashboard-v3/past-day`): the date as its title, "6 of 8 done" (Natural assignment not counted), the day's tasks numbered and grouped as on Home, each saying what happened or "Not recorded", read only, then Edit this day (to My reports for that day) while it can still be reported, "You can change this day until Tue 15 December", or "This day can no longer be changed". Then the tasks numbered one to nine in the Pastor's order under three group pills (Devotion and Ministry: icon, name and "1 of 4"; Natural assignment: "· optional").
    - Devotion: **Prayer Watch** shows "1 of 3 watches kept" (no bar: the ticks show it, user, 11 December 2026) and folds open (open at first) to Morning, Afternoon and Evening side by side (user, 11 December 2026): three compact soft cells, each a 20px tick over its name and time, saving as it's tapped; then Another time. **Bible reading** ticks today's planned reading in one tap; its words open the sheet.
    - Devotion goes on with **Hearing the word** (play, and beside it a tick to mark it listened when it was heard somewhere else, user, 11 December 2026: a Doctrinal day through its progress route, a plan day's episodes through the plan; it fills the row at once and rolls back with a message; a teaching marked listened stays in its row, done, until the next day on both paths, on Home and My reports alike, and is never replaced by the next one, user, 26 December 2026; otherwise, catching up, it's the first teaching not yet both heard and answered) and **Assessment** (the quiz, Doctrinal path; never "What did you learn today").
    - Ministry: **Online ministry** on its own (Pastor), then, for people who report, **Evangelism** in person only, **Discipleship** and **Meetings**. All four are a plus (user, 16 December 2026: Yes or No belongs to My reports, and You Home stays plus buttons so its ministry rows match each other): the plus opens the part's own sheet, Online ministry's being where you shared with Share what you learnt in it, and Meetings' the meeting sheet. A No given in My reports counts here as answered and shows its reason; its tick opens the part's sheet. Someone who doesn't report has Online ministry as Share what you learnt only, not counted. Then **Natural assignment**, its own group, numbered but optional: never counted (user, 12 December 2026). It opens `/dashboard/assignment`, which stays in You and steps back to Home (Pastor, 12 December 2026: it used to land in Community's Reports).
    - A group waiting on the person's answer sits between the band and the tasks, as one row that's gone once answered (user, 27 December 2026): "Finish joining Yaba group" after a group's link, else "You’re invited to Ife group" with the leader's full name, or "2 group invitations".
    - Invite someone and the month's leaderboard follow.
  - **Community Home:** "Daniel, here’s what to catch up on" ("Daniel, you’re all caught up"), "3 things need you across your communities", on the same sky band as You Home's opening (Pastor, 15 December 2026: for contrast), then a row each for Your reports, Your groups’ reports (anyone who leads; only the groups they lead; names when one or two are left), Updates from your groups (hidden when nothing is new), Feed and Inbox. What's waiting is a soft amber chip ahead of the quiet line ("2 to fill in · Ministry and Meetings", "3 yet to report · 5 of 8 reported today"); what's new carries a small blue count (Updates, Feed, Inbox); the control is an arrow, or a tick when all in. Then the invitation row, "Groups you’re in", "Groups you lead" (Pastor, 15 December 2026: they were "Who looks after you" and "The groups you look after"), "Other groups you’re part of" and "Who could you bring in?".
- **Your progress** (the Teaching, Prayer Watch and Assessment counts) left Home too (Pastor, 2 December 2026): the card carries tracks done, Today carries the ticks, and the readiness page keeps the certificate counts.
- **The Share what you learnt pop-up** (user, 11 December 2026) opens outside the dashboard shell, so it sets the dashboard faces itself: a 20px Sen title, Be Vietnam Pro for the rest, weight 500 at most, the segmented toggle for reflection or video, and 36px controls with 10px corners, never pills.
- **Share what you learnt today** left Home (Pastor, 2 December 2026). Sharing a teaching stays in the player and the lesson sidebar.
- **Text over art is always live text**, never baked in.
- **The lesson page is calm** (user, 3 December 2026): blue only for play, the seek bar, the selected tab's underline and Continue. The player is a white panel with a thin edge; Listened and the tab ticks are the deep green "done" ink, never filled blue; secondary actions (Read, Previous) are dark text. Listen-only teachings show just the player and one line.
- **The Doctrinal path's plan page** (Pastor and user, 3 December 2026; `/dashboard/sogp/plan?path=traditional`, mockup `/preview/dashboard-v3/doctrinal-levels`): "Plan your doctrinal path", a Suggested path | Choose your path toggle, one search box. Suggested: "In this order", one row per level with its count and dates, each opening to its numbered, dated teachings, then Use this path. Choose your path: the plan picker, every level closed at first. No summary card.
- **The Podcast sheet** (user, 27 December 2026: the first draft was "so verbose and wordy"; preview `/preview/dashboard-v3/podcast-path`): "Podcast" (or "Your podcast"), two tick boxes, New episodes ("Monday to Saturday") and Past episodes. Past episodes folds open to one row naming the choice with "Change ›", and "How many episodes a day?" with its answers as radio buttons, one under the other (`PaceChoice`; user, 27 December 2026: clearer than a 1 | 2 switch; Video series asks the same way). Then "About 32 min a day" and one button, pale until something changes. Never explanations or a week chart. "Change" is a second step in the same sheet: Suggested order first, then a row per series with a numbered circle for its turn, folding open to its parts. A finished series keeps its circle: picking it reads "12 episodes · to hear again" (user, 27 December 2026), and a heard part is quieter but can still be tapped. The Podcast card names what's chosen, with "Change episodes or pace".
- **New episodes on Learning** (27 December 2026): the card leads with the new one ("New today", "Missed on Friday", or "Up to date"), then "This week’s new episodes" as date-tile rows, Monday to Saturday. A long series name takes two lines on the card, never cut off.
- **Three paths** (user, 27 December 2026): the Doctrinal path, Podcast and Video series. The Personalised path was removed on 4 December.
- **The Video series sheet and watch page** (user, 27 December 2026; preview `/preview/dashboard-v3/video-path`): the path's card is butter (#fbeab4 family) with a small still of the speaker and a play mark. The sheet is the Podcast sheet's shape: a row per series with a numbered circle for its turn, then "How many videos a day?" as radio buttons, then Start watching. Never explanations. The watch page is the player (tall videos stand on a dark field, at most 62% of the screen), the title with "Discipleship foundations · 3 of 10" and Mark watched beside it, then Up next, three at most. Words are watch and watched, never listen, for videos.
- **Choosing a learning path, as drawers** (user, 2 December 2026; supersedes the inline panels below): someone already on a path sees "Your SOGP path", then "Your current path" (its card alone, the Doctrinal one saying its level, "Level 1 · 1 hr a day", and no "Current" pill) then, on the Doctrinal path, "Switch to another level" (a row per other level: "Level 2 · Doctrinal summaries" over "5 of 12 done", opening the Doctrinal drawer with that level chosen), and "Switch to another path" (the other two); someone new sees "Choose your SOGP path" with all three. The page is three calm cards (no paper grain; the current path has a thin soft edge, never a thick outline) and "Tap a path to see where it leads and start". Tapping a card opens its details in a bottom sheet (`ReportSheet`), where the choice is made and the start button lives. Levels are separate Doctrinal paths: the Doctrinal sheet asks "Which level?" with every level open (no locks), each showing its own progress, then the chosen level's tracks dated one a day from today, then "Then choose Level 2, 3 or 4, or what’s next". The certificate still counts every level.
- **Choosing a learning path** (user, 24 November; `path-chooser.tsx`, mockup `/preview/dashboard-v3/learning-path-onboarding`):
  - Three cards in the learning-card family: Doctrinal path (coral, gem), Podcast (sky, headphones), Personalised path (sand, cassettes). Each has a title, one line and one fact chip, and nothing more.
  - Tapping a card opens its details in a separate white panel under it, never inside the card; tapping again closes it. The chosen card keeps an ink outline and a check.
  - Choices inside a panel read as choices: tiles with a radio dot, or a lock when not yet open. SOGP shows only the chosen level's tracks, with plain dates ("24 Nov", no weekday) in a quieter grey, then one closing line. Never a dotted timeline.
- **Learning is today's steps** (Pastor and user, 27 December 2026; `/dashboard/sogp`, `components/sogp/learning/learning-hub.tsx`, logic in `lib/dashboard/learning-today.ts`, previews `/preview/dashboard-v3/learning-slim` and `podcast-path?view=learning`, mockup `learning-home`; it replaced the blue card and Rest of the month). The Homes' rows under You Home's sky band:
  - **A welcome:** "Hello, Daniel" then "Keep growing in God’s word", so it doesn't repeat You Home's (Pastor, 29 December 2026), then today's line small, ending in the count: "Here’s today’s teaching for you" ("Carry on with today’s teaching" once something is done or part-heard, "You’re all done for today"), then "0 of 3 done". Never the level or the path at the top.
  - **Today's steps, numbered from 1:** the teaching (play, a tick, and a small bar with "31 min left" once started), Assessment, Written response; on the podcast path each thing to hear, then Share what you learnt. Never number a teaching by its place in the level here: a lone "4" reads as if three steps are missing.
  - **Your learning**, one row each, stacked, never side by side: Change path, Ask a question (opens the question sheet in place), Certificate, History.
  - **At the foot, folded shut:** the level ("Level 2 · Doctrinal summaries", "3 of 11 listened"), the podcast plan, or this week's new episodes. Nothing still to come shows until it's opened: no Tomorrow, no Up next, no dates.
- **Play is one tap** (user, 27 December 2026): a play button on Learning, You Home or My reports opens the teaching's page and starts it where they stopped (`playHref`, `?play=1`). If the browser blocks sound, the player waits, ready to tap, with no error.
- **The month calendar** (Pastor, 25 November 2026): calendars show the calendar month, the same for everyone, never a window counted from when someone started.
  - It grows out of Home's day strip: Monday-first weeks of 32px round days. A day you learnt fills in soft blue (#e4ebfd on #2331ae); today has the blue ring on a `--status-blue-bg` cell; later days are muted.
  - Two 5px dots sit under each past day: Prayer Watch, then Bible reading, blue when done and grey when not. One blue and grey only: nothing on a calendar needs attention, so never amber.
  - Tapping a day opens what it held, or what's planned, in a quiet #f6f7f9 panel under the calendar that folds open and shut (`grid-template-rows`); never a sheet. Each line says its state in words. A Prayer Watch or Bible reading that isn't recorded ends "· Report it", linking to My reports for that day while it can still be reported (the last eight days), and otherwise to the Prayer Watch page for that date (user, 2 December 2026).
  - Home folds it to this week with "See all of November"; the other weeks unfold in place.
  - The month page steps back (user, 10 December 2026): ‹ › beside the month's name, 32px bordered squares, as far back as the cohort's start (`?month=2026-10`). A past month reads "What you did in October", keeps its counts and calendar, and drops the plan and its note.
- **Your history** (user, 10 December 2026; `/dashboard/sogp/history`, after a member who'd finished the Doctrinal path and moved to Podcast couldn't find it): "Your history", "What you completed in SOGP", then a By SOGP | By month toggle. By SOGP is a row per Doctrinal level begun ("Level 2 · Doctrinal summaries", "11 of 11 teachings · finished 6 Oct") and one for the podcast; a level opens its teachings in order, each with when it was heard and its quiz, opening to listen again, with the title given the whole row. By month lists every month from the cohort's start, newest first, with the days learnt (counted as the calendar counts them), each opening that month. The old `/dashboard/sogp/traditional` address opens History.
  - Dates are the date: never "Day 10 of 28" or "Day 4 of 30". Plans count episodes ("Episode 19 of 30") and say how they fall across months ("6 in what's left of November and 24 in December").
- **Home and Learning use the same words** (user, 28 November): progress counts say what they count ("3 of 11 listened", "8 of 50 PPC teachings done"). After the cohort ends, Learning says you can carry on at your own pace.
- **No illustrations on the Homes** (Pastor, 11 December 2026): the 10 December Home cards and their art were removed. Cards stay fine in Library.
- **Library** (Pastor, 12 December 2026 voice note: arranged per section, each opening into its own page; user, 14 December 2026 chose the layout; `components/dashboard/library/library-home.tsx`, `library-course.tsx`, `library-advanced.tsx`, logic in `lib/dashboard/library.ts`, preview `/preview/dashboard-v3/library` with `?section=ppc` or `advanced`): "Library", "All our resources in one place", then:
  - **Three section cards** in the learning-card family (field, object tile, paper grain), the course across the top and the other two side by side under it (two by two was tried: it wraps the names and lifts the Welcome Pack among the sections). Each card is its title, one line, then its count with a thin bar in the card's ink, or a Coming soon tag.
    - **Pleros Perfecting Course** (its name, so capitalised), coral with the gem, "9 of 50 listened" ("50 teachings" when not enrolled), opens `/dashboard/library/ppc`: PPC 1 Foundations, PPC 2 Doctrinal summaries and PPC 3 Foundational teachings as the Homes' light rows without icon tiles, each with its count and bar, the first unfinished level open, folding open to its numbered teachings. Every teaching has a tick to mark it listened, open yet or not, wherever it was heard (user, 12 December 2026; `markTeachingHeardAction`, the same save as the lesson page's Mark listened, so it counts the same); a teaching that's open also opens its lesson from its title. Someone not enrolled sees the levels and "Enrol in SOGP to listen and keep track", with no ticks.
    - **Pleros Podcast**, sky with the headphones, "19 of 64 listened" (the feed's episodes, each once), opens the Podcast page.
    - **Advanced PPC**, lilac with the mountain path, "PPC 5, after PPC 1 to 3" and Coming soon, opens `/dashboard/library/advanced-ppc`: Coming soon, "The recordings are being prepared" and a quiet "Tell me when it’s ready" link (never "Advanced SOGP" here).
  - **Other resources: two portrait cards side by side** (user, 14 December 2026), white with the cover at its own 5:7 over the title and line:
    - **Welcome Pack**, "Your books and gifts", in the blue Introduction to God's Purpose audiobook card made for it (`welcome-pack-main-gift/audiobook-purpose-welcome-card.png`), opening the Welcome Pack's gifts. The orientation video and app setup stay on the Welcome Pack's own page.
    - **Video series**, "34 videos" (every video behind it), on a calm still of the speaker, eyes open and a closed-mouth smile, cut two seconds into the Local Church video (`public/assets/dashboard/library/discipleship-foundations-calm.webp`; mid-word and end-of-video frames looked odd, user, 14 December 2026) with a play mark, opening `/dashboard/library/videos`: Discipleship foundations first ("10 videos · Salvation to the local church", opening the discipleship journey), then Most Important Questions (wide), Gospel Answers and Discover Purpose, opening their pages. Speakers are framed on the face (`data-face`); the portrait foundations still takes a 4:3 frame so it shows head and shoulders, not a close-up. The Video series page has its own stills (user, 14 December 2026): the wide foundations card a real smile from the close of the Baptism of the Holy Ghost video (`discipleship-foundations-baptism.webp`; a Nano Banana smile looked nothing like him, so never AI-change his face there), and Most Important Questions the Salvation video at 1:01, open hands over the open book, retouched with Nano Banana for a warm smile and a brighter, warmer tone (`most-important-questions-open.webp`; the first frame read dark and gloomy). Never a speaker caught mid-word.
- **No blue hero card:** Learning's went on 27 December 2026 (user). Illustrated tiles take their own complementary palette.

### Interaction

- **Pop-ups:** bottom sheets (`ReportSheet`) on phones. My reports never sends you to another page to fill a part. A sheet stays in the part of the screen the keyboard leaves, and one whose rows grow as you type (Evangelism, Discipleship) keeps one height with `steady`, so only its body scrolls (user, 26 December 2026).
- **A page left open across an update** can't save. Saves that throw go through `saveFailure` (`lib/stale-page.ts`), which says "Pleros was updated while this page was open. Reload it, then try again." Never blame the connection for that.
- **Optimistic saves:** update local state at once, run the server action, replace with the saved truth, or roll back and show the error in the sheet or page (`role="alert"`). Use temporary negative ids for rows not yet saved, and disable editing them until they are.
- **Motion** (loosened by the user, 24 November: be inventive):
  - Use motion to explain what changed: a chosen card opening to its details, a count filling as you add things, a check popping in, a list item sliding to its new place. Reach for it wherever it makes a step feel alive, not only where it's required.
  - Any property may animate when it reads well: height through `grid-template-rows` (0fr → 1fr), colour, shadow, clip-path, size, layout (View Transitions, FLIP). Prefer transform and opacity for anything that runs often or on long lists, and keep it smooth on a mid-range phone.
  - Use the `--ease-out` and `--ease-drawer` tokens. Keep it quick: about 150–300ms for most UI, up to about 450ms for a larger reveal.
  - Anything that animates in animates out the same way (hold it mounted with `data-closing`). Never swap layout markup at the start of a size change.
  - Always honour `prefers-reduced-motion`: drop the movement and keep the end state.
- **Tabs that are routes** (Oversight) are `Link`s with `scroll={false}` and idle prefetch (`useIdlePrefetch`). In-page toggles are buttons with `role="tab"`.
- **Search in pickers:**
  - names only, never email;
  - full matches first (`nameSearch` in `lib/db/name-search.ts`);
  - episode search is deduped and ranked (`lib/podcast-episode-search.ts`).
- **Pickers:** the new-message picker closes when you choose someone. Long lists open near where the person left off and use "Show earlier" / "Show more", eight at a time, plus a search box.

### Oversight opens on Reports

(Pastor's voice note, 14 December 2026; user's changes the same day; mockup `/preview/dashboard-v3/oversight-reports`; product rules in AGENTS.md.)

- **Plain status:** Reported (with the time, in the green "done" ink) or Not reported (amber), never "All in" or "Devotion missing" in a list. Part-way counts as Not reported.
- **Days:** the day strip is My reports' rings, seven across, each filling with how much of everyone reported; the day on show is solid blue.
- **No counts strip and no days-missed line** (user, 16 December 2026): the rings and each group's chip say it. Days missed show only beside a person ("3 days missed").
- **Groups:**
  - only the groups you lead at the top;
  - a group shows the same coloured chip as Structure, "5/7 reported": green when all are in, amber part-way, red when no one has (user, 16 December 2026; `RateChip`, `components/dashboard/church/group-oversight/rate-chip.tsx`);
  - one tap opens a group's page;
  - never "by 9 pm", and never a fold-open group.
- **Long lists:** a name search sits above them; a group adds the All | Not reported | Reported segmented filter with counts.
- **A person** opens in a bottom sheet over the list, so going through several keeps your place.

- **Seen** (Pastor, 29 December 2026): a submitted report carries a blue "New" chip (#e4ebfd on #2331ae) until the overseer opens it and presses Mark as seen, then a small blue tick and "Seen"; the sheet's foot then leads on to the next one, pale blue.
  - **Everywhere it's said, it is one plain line** beside a 20px pale blue tick (`SeenLine`): "Seen by Tunde Bakare". Never a stamp, a badge or a tilt (user: "it feels out of place"), and never when it was seen (user, 29 December 2026).
- **Meetings held** (Pastor, 29 December 2026; user, 30 December): under the groups, a segmented switch for the day on show or Last 7 days, then line tabs, Meeting type and Leader, so both groupings sit at the same level. Each type (rose tile) or leader (initials) is a card, always open, with a row per meeting: the leader or the kind, the time (with its day over seven days) and how many were present. A meeting opens its details in a sheet. No "Who attended a meeting" row.

### The weekly report card

(Pastor, 29 December 2026: "more colour, more life, not all white"; apricot, user's choice; `components/community/report/report-card/`; previews `/preview/dashboard-v3/report-history/2026-12-07_2026-12-13` and `/preview/dashboard-v3/home?card=traditional&report=popup`.)

- **Apricot is the report card's own colour** (#fbd3b4 on #6a2c10, circles #d2602a, table on #fff6ef, with the paper grain). Nothing else on the dashboard uses it as a surface.
- **The card:** the dates, "6 of 7 days reported" and a circle a day (a missed day is a dashed circle, never red or amber), then a table of every part against its seven days with the week's total: Devotion blue, Ministry green, Meetings rose. A day that doesn't count is blank. Last, who has seen the reports.
- **On You Home** it pops up once ("Your week is in"), then waits as an apricot row between the band and the tasks until it's opened. The row gives its dates only.

### Structure's group rows

(Pastor, 15 December 2026; `SplitGroupRow` in `components/dashboard/church/group-oversight/structure.tsx`.) A group row does two things: tapping its name opens the group, and a chevron on the right (Home's grey fold control, a 28px circle in a 40px target, soft blue while open) folds its members open in place. The fold animates with `grid-template-rows`. Inside a leader's row this gives a second level (leader, group, members), the accepted exception to one level of nesting; the nested rows drop "Led by", since the leader's name is just above.

### The certificate

- **Only the PPC levels** (Pastor, 6 December 2026; `/dashboard/sogp/readiness`, mockup `/preview/dashboard-v3/ppc-certificate`): "Your PPC certificate", "For completing the PPC teachings, Levels 1, 2 and 3 · 8 of 50 done", then What it covers (a numbered row per PPC level with its count), Also needed (group reviews, morning Prayer Watch), then the certificate itself. Podcast learners first see "Podcasts don’t count towards it" with a way to the Doctrinal path. Same rows as the Homes.

### Evangelism and discipleship sheets

A name and one other box per row (Pastor, 6 December 2026): evangelism takes a phone number (optional), discipleship takes what you did as chips that open once a name is written. Empty rows are a bare field with no card; a filled discipleship row becomes a card. "Add another person" is a dashed 36px button. Never bring back steps, method pickers or outcome counts without the Pastor.

### My reports in You Home's rows

My reports (Community Home → Your reports, `components/community/report/daily-report-sections.tsx`; mockup `/preview/dashboard-v3/my-reports-rows`, live component in `/preview/dashboard-v3/report-yes-no`) speaks You Home's language (user, 12 December 2026: it read as a different app):

- "My reports" with History as a quiet link, then "Today, Saturday 12 December · 4 of 6 reported".
- The last eight days as Home's rings, eight across, each filling with how much of it was reported (all in, part, nothing), today solid blue, the day on show washed #eef2fd.
- A replica of You Home's rows for the day on show (user, 12 December 2026): the same tasks, numbers, groups and controls. Devotion: Prayer Watch with the three watches inline and Another time, Bible reading ticked in one tap when there's a planned reading (its words open the sheet), Hearing the word with play and a listened tick on the Doctrinal path (its words open the Teaching sheet for a podcast or other), and Assessment. Ministry: Online ministry, Evangelism, Discipleship and Meetings, each answered Yes or No. Then Natural assignment, "· optional", never counted. All eight reportable days have rings.
- **Yes or No, not a plus** (Pastor, 14 December 2026; user, 16 December 2026: Online ministry as well, on My reports only; You Home keeps its plus buttons): Online ministry, Evangelism, Discipleship and Meetings not yet answered ask "Did you do any online ministry today?", "Did you do any evangelism today?", "Did you disciple anyone today?" and "Did you attend a meeting today?" with **No | Yes** on the right (32px compact actions, 10px corners, Yes in the soft blue). Yes opens the part's pop-up (the step form when the pop-ups aren't there); No opens the short reason sheet. Online ministry's Yes asks where the word was shared (the platform chips) and its No asks why ("Failed to engage"; user, 16 December 2026); both sheets offer **Share what you learnt** (a soft blue card, #eef3fd with a white share chip, so it stands apart from the reason field; a row opening the card or video pop-up, saving what's ready on the way) whenever there's a teaching to share, and once answered the row keeps a quiet "Share what you learnt" under its words. Evangelism, discipleship and online ministry offer "Failed to engage" (just those words), evangelism with "Not my outreach day" first; meetings offers only "There was no meeting today" and "I couldn’t attend". Never health or travel reasons (user, 27 December 2026). Once a part has something saved it shows as done, the pale wash and a tick, with a quiet "Add another" under its words (user, 12 December 2026: a plus on a blue row read as selected); saved entries and meetings sit under their row with Edit and Remove.
- **Saved names fold away** (user, 14 December 2026; mockup `/preview/dashboard-v3/report-saved-people`, `daily-report-sections/saved-part.tsx`): a saved Evangelism or Discipleship row reads the day's count ("2 people followed up", "3 people reached · 1 saved") and its control is the grey chevron, not the tick. Tapping it or the words folds open each report's people (28px initials circle, full name, and Saved, Filled or Healed for evangelism), discipleship's "what you did" once per report (it's saved per report), then Edit in blue and Remove in grey, once per report, never underlined. Two reports on one day sit one under the other with a hairline. With nothing to open (no names on a view-only day) the row keeps its tick. Never the old activity card here: no inner box, no icon, no second title.
- **Submit at the foot** (Pastor, 15 December 2026: a report that sends itself feels flaky): a white panel after the rows with one line and a 38px blue "Submit today’s report" ("Submit Monday’s report" on an earlier day), the page's one primary action. Until Online ministry, Evangelism, Discipleship and Meetings are answered it is a pale disabled blue and the line names what's left ("Answer Online ministry and Meetings, then submit."); once ready, "Your oversight sees this report once you submit it." After submitting, the panel gives way to the same round pale blue tick as the seen line, level with its first line: "Submitted to your oversight for today" in ink (user, 29 December 2026: never a bare tick floating beside wrapped text). Nothing under it, and nothing about how many days back can be reported. Who has seen the report sits at the top of the page, under the date line, never down here. Never a review step.
- Never section cards, status pills or amber on this page.
- **History** (user, 26 December 2026; preview `/preview/dashboard-v3/report-history`): My reports never gets Day, Week or Month tabs; looking back lives on History. "History" with a Choose dates button, then a Weeks | Months segmented toggle over one list: each row a 28px ring filling with the share of days reported (Home's pale tick when all are in), the name ("This week", "30 November to 6 December") and "6 of 7 days reported". No totals or count strips on the list (user: "I don't think those KPI stats are the best"). Opened, a week is its report card (below, 29 December 2026) then its days; a month shows its calendar of rings, then What you did, then its weeks. Choose dates is a sheet: quick ranges, then one calendar tapped for the first day and the last.

---

## 3. The public site (everything outside `/dashboard`)

- **Shells:**
  - page roots include `.site-font-theme`;
  - full-bleed bars use `.site-shell-bar-inner`, content uses `.site-shell-page`, and SOGP content pairs it with `sogp-shell-page`;
  - nav and footer come from `PublicSitePageShell`, `HomepageNav` and `HomepageFooter`.
- **Typography:** use the shared classes (`site-hero-eyebrow`, `site-hero-heading`, `site-section-heading`, `site-section-intro`, `site-pathway-title`), not ad hoc sizes. Display headings have no full stop.
- **Colour:** brand blue CTAs and soft sky. Questions and podcast surfaces lean bright, low-saturation yellow or olive, never orange.
- **Community photography:** greyscale under a dark overlay, featuring Black and African people. The blue tint was rejected.
- **Controls:** public controls keep 44px targets. Desktop nav dropdowns are full-width stacked panels. The mobile drawer is square-cornered and fully off-canvas when closed.
- **The way into the dashboard** (Pastor, 30 December 2026: the website's main job is to get people using their dashboard; user, same day; `components/home/site-dashboard-button.tsx`, `homepage-dashboard-card.tsx`, `lib/website-viewer.ts`):
  - **Every public page's top bar** has one lime "Dashboard" button, beside the menu on phones, and the bar stays in view while scrolling.
  - **The homepage opens on a sky card:** "Grow in God’s purpose, one day at a time" for someone new, with a drawn phone beside it, cut off at the card’s foot, showing the dashboard with the old blue teaching card and a group (user: a phone, and a teaching rather than a task list); "Welcome back, Daniel" and "Visit your dashboard to continue your journey in God’s purpose." for someone who has used their dashboard on this device. Its text is deep ink (#141b34), never grey-blue on the sky.
  - It has a close button, and stays closed on that device; the top bar's button never goes.
  - Someone new who taps Dashboard first sees three reasons to have one, then Create or Log in.
  - No SOGP pop-up over the homepage: the card does that job.
- **SOGP landing (`/sogp`):**
  - no navbar;
  - white hero with a four-part headline, the welcome video, and "Enrol for free" only after free access is explained;
  - a compact curriculum accordion and a FAQ accordion;
  - no mention of Telegram (user, 30 December 2026): one wide Pleros Dashboard card under "The platform you will use".
- **The Library (`/library`)** (user, 28 December 2026: "modernise that track list"; `app/(site)/library/_components/`):
  - **Rows, not a table:** a 40px round play button, the title (15px medium) over one quiet line (length, or "31 min left" with a small bar once started, or "Listened", then the date), and Download. The whole row plays. The one chosen takes a pale wash (#eef2fd) and a solid blue button with a white icon, never a dark row; icons take their button's colour (`PlayGlyph`), so a white icon never lands on white.
  - Titles drop the date they end in (`lib/teaching-title.ts`), and dates read day first.
  - **Continue listening** sits above the series, with the last one they were part-way through.
  - **The player bar:** the seek bar with time so far and time left, speed (1× to 2×), back 15, play, forward 30; previous, next, volume and download join from 768px. Dragging the seek bar only moves the time; the recording jumps on letting go.
  - **Say when it can't play:** "Couldn’t play this. Tap to try again." Show pause only once the browser says it's playing, and a turning ring while it connects.
- **Enrolment (`/sogp/enrol`):**
  - mobile hero about 38px over two lines;
  - 13px labels, 14px buttons and select values, 12px helpers, 16px free-text inputs;
  - required labels have asterisks;
  - validation runs on submit only (blur stays neutral, and an incomplete submit focuses the first error);
  - empty selects are muted, and chosen values get strong text and a blue chevron;
  - the CTA is "Continue setup", and the privacy note is left-aligned.
- **Learner auth** (`/login`, `/forgot-password`, `/reset-password`, `/setup`):
  - compact: 24px headings, 14px body and buttons, 13px labels, 12px helpers, 16px inputs;
  - a code-native abstract geometric panel (blue, sky and green with coral and sand) with tactile grain.
- **Emails:** one table-based shell (`lib/email/templates.ts`):
  - soft sky header, lime eyebrow, white content, brand-blue button;
  - Sen headings and Be Vietnam Pro body with safe fallbacks;
  - MSO support;
  - no emoji.
- **Partner page (`/partner`):** below the hero and intro it is the dashboard Partner tab itself (user, 13 November: the same design): `PartnerGiving` from `components/dashboard/library/partner-home.tsx`, in the dashboard fonts and cards on the warm canvas, wrapped by `components/home/partner-giving-sections.tsx`. Give now and Pay online open the dashboard's Pay online sheet; Report giving links to `/dashboard/partner`, which asks visitors to log in. Change it in one place and both pages follow.
- **Prayer Watch times:** Morning 5:30 am, Afternoon 12:30 pm, Evening 8:30 pm. They show as a connected low-radius strip.
