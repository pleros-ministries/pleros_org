# No push notifications or reminders in the web app (14 December 2026)

The user decided that notifications and reminders arrive with the mobile app, not the web app. Push and reminders were removed; the bell and every email stay.

## What went

- Web push: `lib/push`, the subscribe and unsubscribe routes, the `web-push` package, the service worker's push handlers (`public/sw.js` now only keeps Pleros installable), `PushBindingSync`, and the push half of `notify()`, message sends and PPC staff assignment notices.
- Reminders: the five-minute dispatcher (`/api/cron/reminder-dispatch`), `/api/cron/new-video-check`, `/api/ppc/cron/inactivity-reminders`, the daily report reminders and the leaders' Remind buttons in Oversight, Profile › Notifications and reminders, the Prayer Watch reminder prompt, and the PPC and Pre-SOGP push panels.
- The Welcome Pack's setup is now "Get the app", the install step alone. It counts as done once `app_installed_at` is set.

## What stayed

- The bell (`community_notifications`) and every email (Ask Pleros, contact form, PPC staff assignments, invitations, passwords).
- `/api/cron/sogp-reminders`: the daily discipleship alerts and Monday digest, now in the bell only. The path keeps its old name because Railway's `cron-daily` calls it.
- The tables (`push_subscriptions`, `site_web_push_subscriptions`, `notification_checkpoints`, `daily_report_preferences`, the reminder columns of `learner_notification_preferences`). Nothing reads them. Dropping them needs a hand-written migration and the user's yes.

## Still to do outside the code

- Delete the Railway `cron-reminders` service. Its endpoint is gone, so it now gets a 404 every five minutes.
- The VAPID variables on Railway are no longer read and can go.

## Also in this change (React Doctor, 14 December 2026)

- Production refuses to start without `BETTER_AUTH_SECRET` (`resolveAuthSecret`), instead of signing sessions with a secret in the repo.
- The audiobook track list no longer renders different links on the server and client.
- The guided tour's pending timers are cleared when the step changes, so a late one can't skip a step.
- `doctor.config.json` keeps `.next` and `.venv-pdf` out of React Doctor's scans.

## React Doctor warnings (14 December 2026, second pass)

- 417 warnings were fixed or checked across about 165 files: field and control labels, keyboard access on clickable rows, Intl formatters hoisted (dates now pinned to Africa/Lagos and `en-GB` where they were browser-dependent), independent awaits run together, Set lookups in loops, prop-to-state syncing done during render, and a real index-key bug in the SOGP preparation editor. Loops that must stay sequential (transactions, ordering, the pool of 10) say why in a comment.
- Left on purpose: structural rules (high complexity, giant components, non-component exports, duplicated JSX), autoplay on media people tap to hear, `preventDefault` on optimistic client forms, and Drive iframes that still need a sandbox check in the browser.
- Content-editor HTML (lesson notes, response prompts, marking guides) now renders through `safeHtml` (`lib/safe-html.ts`, `isomorphic-dompurify`) in all six places (user, 14 December 2026).
- Score: 28 at the start, 37 after the first pass, 41 now. Structural warnings hold the rest.
