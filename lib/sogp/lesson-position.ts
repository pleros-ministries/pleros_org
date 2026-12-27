/**
 * Where someone stopped in a Doctrinal teaching (user, 27 December 2026), kept on this device only and
 * keyed by the recording. Podcast episodes keep theirs on the server. Browser storage can be off, so
 * nothing here throws.
 */
export type LessonPosition = { seconds: number; duration: number };
const key = (src: string) => `pleros-lesson-position:${src}`;

/** The raw saved value, so a component can subscribe to it as a stable string. */
export function rawLessonPosition(src: string | null | undefined): string | null {
  if (!src || typeof window === "undefined") return null;
  try { return window.localStorage.getItem(key(src)); } catch { return null; }
}

export function parseLessonPosition(raw: string | null): LessonPosition | null {
  if (!raw) return null;
  try {
    const { seconds, duration } = JSON.parse(raw) as Partial<LessonPosition>;
    return typeof seconds === "number" && typeof duration === "number" && Number.isFinite(seconds) && Number.isFinite(duration) && seconds > 0 && duration > seconds ? { seconds, duration } : null;
  } catch { return null; }
}

/** Kept once properly under way, and dropped near the end so the next listen starts from the top. */
export function saveLessonPosition(src: string, seconds: number, duration: number) {
  if (!Number.isFinite(seconds) || !Number.isFinite(duration) || duration <= 0) return;
  try {
    if (seconds < 5 || seconds / duration >= 0.97) window.localStorage.removeItem(key(src));
    else window.localStorage.setItem(key(src), JSON.stringify({ seconds: Math.floor(seconds), duration: Math.floor(duration) }));
  } catch { /* Storage is off or full: it just starts from the top next time. */ }
}
