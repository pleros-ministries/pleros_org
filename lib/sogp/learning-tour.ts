/**
 * The guided tour for new learners (user, 24 November; mockup
 * /preview/dashboard-v3/guided-tour). Spotlight steps over the real pages:
 * choosing a learning path, then the steps for whichever path they tap, then
 * Learning and Home. Steps find their targets by `data-tour` attributes.
 * Pure: no DOM, no database.
 */

// Video series joined as a third path (27 December 2026); the Personalised path was removed (user, 4 December 2026).
export type TourPath = "sogp" | "podcast" | "video";
export type TourMode = "suggested" | "own";
export type TourStatus = "active" | "done" | "skipped";
/** The dashboard pages the tour visits. */
export type TourRoute = "home" | "choose" | "plan" | "learning";
export type TourAdvance = "next" | "tap" | "tap-nav";

export type TourStep = {
  id: string;
  route: TourRoute;
  kind: "sheet" | "spot";
  /** The `data-tour` value of the thing to spotlight. */
  target?: string;
  advance: TourAdvance;
  title: string;
  body: string;
  /** On tap steps, what to tap. */
  tap?: string;
  /** Skipped when its target never appears (the leader banner shows only after a link join). */
  optional?: boolean;
};

export type TourNames = { firstName: string; leaderFirstName: string | null };

export const TOUR_ROUTES: Record<TourRoute, string> = {
  home: "/dashboard",
  choose: "/dashboard/sogp/path",
  plan: "/dashboard/sogp/plan",
  learning: "/dashboard/sogp",
};

export function routeOf(pathname: string, routes: Record<TourRoute, string> = TOUR_ROUTES): TourRoute | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  return (Object.entries(routes) as Array<[TourRoute, string]>).find(([, href]) => href === path)?.[0] ?? null;
}

export function tourSteps(path: TourPath | null, names: TourNames): TourStep[] {
  const leader = names.leaderFirstName;
  const welcome: TourStep = { id: "welcome", route: "home", kind: "sheet", advance: "next", title: `Welcome to Pleros, ${names.firstName}`,
    body: leader ? `You joined ${leader}’s group. ${leader} leads your group and will walk with you. First, let’s set up how you’ll learn. It takes about a minute.` : "Let’s set up how you’ll learn. It takes about a minute, and you can change it later." };
  const common: TourStep[] = [
    welcome,
    { id: "start", route: "home", kind: "spot", target: "home-learning", advance: "tap-nav", title: "Start here", body: "Your first task is choosing a path.", tap: "Tap Choose a path" },
    { id: "paths", route: "choose", kind: "spot", target: "paths", advance: "next", title: "Three ways through SOGP", body: "The doctrinal path is a teaching a day, with a quiz and a written response. Podcast is shorter episodes. Video series is teachings to watch." },
    { id: "pick", route: "choose", kind: "spot", target: "paths", advance: "tap", title: "Pick the one that fits your days", body: "Each one shows where it leads before you commit.", tap: "Tap a path" },
  ];
  if (!path) return common;
  const end: TourStep[] = [
    { id: "card", route: "learning", kind: "spot", target: "learning-card", advance: "next", title: path === "sogp" ? "Today’s teaching is here" : path === "podcast" ? "Your first episode is ready" : "Your first video is ready", body: path === "sogp" ? "Each day, press play here, then answer the questions. Missed a day? It waits for you." : "Each day, press play here. Missed a day? It waits for you." },
    { id: "your-path", route: "learning", kind: "spot", target: "your-path", advance: "next", title: "Everything else is here", body: "Change your path, ask a question, or see your certificate and what you’ve finished." },
    ...(leader ? [{ id: "leader", route: "learning" as const, kind: "spot" as const, target: "leader-banner", advance: "next" as const, optional: true, title: `${leader} looks after you`, body: `Keep ${leader} as your leader, or ask for someone else. Either way, nothing else changes.` }] : []),
    { id: "home-day", route: "home", kind: "spot", target: "home-today", advance: "next", optional: true, title: "Your day, on Home", body: "Each part of your day in its own box. Tick each one here as you go." },
    { id: "done", route: "home", kind: "sheet", advance: "next", title: "You’re all set", body: path === "sogp" ? "Start today’s teaching whenever you’re ready. You can replay this tour from Profile." : path === "podcast" ? "Your first episode is waiting. You can replay this tour from Profile." : "Your first video is waiting. You can replay this tour from Profile." },
  ];
  const branch: Record<TourPath, TourStep[]> = {
    sogp: [
      { id: "level", route: "choose", kind: "spot", target: "start-level", advance: "next", title: "Where you start", body: "Three levels: Foundations, Doctrinal summaries and Foundational teachings, a teaching a day." },
      { id: "finish", route: "choose", kind: "spot", target: "level-finish", advance: "next", optional: true, title: "Ours, or your own", body: "Take our suggested path through the levels in order, or choose your own teachings." },
      { id: "go", route: "choose", kind: "spot", target: "path-continue", advance: "tap-nav", title: "Ready when you are", body: "Plan your path next. You can change it later.", tap: "Tap Plan my doctrinal path" },
    ],
    podcast: [
      { id: "listen", route: "choose", kind: "spot", target: "podcast-options", advance: "next", title: "What to listen to", body: "New episodes as they come out, past ones, or both." },
      { id: "go", route: "choose", kind: "spot", target: "path-continue", advance: "tap-nav", title: "Ready when you are", body: "You can change your episodes any time.", tap: "Tap Start listening" },
    ],
    video: [
      { id: "watch", route: "choose", kind: "spot", target: "video-options", advance: "next", title: "What to watch", body: "Tap the series you want, in the order you’d like them, then how many videos a day." },
      { id: "go", route: "choose", kind: "spot", target: "path-continue", advance: "tap-nav", title: "Ready when you are", body: "You can change your series any time.", tap: "Tap Start watching" },
    ],
  };
  return [...common, ...branch[path], ...end];
}

/** Where to pick up: the saved step, or the start when it's gone (renamed steps, a changed path). */
export function resumeIndex(steps: TourStep[], savedStep: string | null) {
  const index = savedStep ? steps.findIndex(step => step.id === savedStep) : -1;
  return index < 0 ? 0 : index;
}

/**
 * The learner's own taps can skip ahead (keeping a path they already have
 * lands straight on Learning). When they arrive on a page a later step
 * belongs to, the tour moves to that step instead of waiting.
 */
export function syncToRoute(steps: TourStep[], index: number, route: TourRoute | null) {
  const step = steps[index];
  if (!step || !route || step.route === route) return index;
  const ahead = steps.findIndex((candidate, at) => at > index && candidate.route === route);
  return ahead < 0 ? index : ahead;
}

/** Validates what the browser may save. */
export function tourInput(value: unknown): { status: TourStatus; step: string | null; path: TourPath | null; mode: TourMode | null } {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Check the tour progress.");
  const input = value as Record<string, unknown>;
  const status = input.status, step = input.step ?? null, path = input.path ?? null, mode = input.mode ?? null;
  if (status !== "active" && status !== "done" && status !== "skipped") throw new Error("Check the tour status.");
  if (step !== null && (typeof step !== "string" || !/^[a-z][a-z-]{0,39}$/.test(step))) throw new Error("Check the tour step.");
  if (path !== null && path !== "sogp" && path !== "podcast" && path !== "video" && path !== "doctrinal") throw new Error("Check the tour path.");
  if (mode !== null && mode !== "suggested" && mode !== "own") throw new Error("Check the tour plan mode.");
  // A tour saved on the removed Personalised path starts its path again.
  return { status, step: path === "doctrinal" ? null : step as string | null, path: path === "doctrinal" ? null : path as TourPath | null, mode: mode as TourMode | null };
}
