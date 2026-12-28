import { useSyncExternalStore } from "react";

/** How far someone got through a teaching, kept on this device only. Seconds. */
export type Place = { at: number; of: number; done: boolean; when: number };
export type Listening = { places: Record<string, Place>; speed: number };

export const SPEEDS = [1, 1.25, 1.5, 1.75, 2];
const KEY = "pleros-library-listening";
const EMPTY: Listening = { places: {}, speed: 1 };
/** Closing words and music: this close to the end counts as heard. */
const END = 30;

let current: Listening | null = null;
let onArrival: Listening | null = null;
const listeners = new Set<() => void>();

function read(): Listening {
  if (current) return current;
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Partial<Listening> | null;
    current = { places: saved?.places ?? {}, speed: SPEEDS.includes(saved?.speed ?? 0) ? saved!.speed! : 1 };
  } catch {
    current = EMPTY;
  }
  onArrival ??= current;
  return current;
}

function write(next: Listening) {
  current = next;
  // Private browsing or a full disk: this visit still remembers.
  try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  listeners.forEach((tell) => tell());
}

export function savePlace(id: number, at: number, of: number) {
  if (!(of > 0) || at < 5) return;
  const now = read();
  write({ ...now, places: { ...now.places, [id]: { at, of, done: at >= of - END, when: Date.now() } } });
}

export function saveSpeed(speed: number) {
  write({ ...read(), speed });
}

/** Where to start a teaching: where they stopped, or the beginning once it's been heard. */
export function startFrom(id: number) {
  const place = read().places[id];
  return place && !place.done ? place.at : 0;
}

export function resetListening() {
  current = null;
  onArrival = null;
}

function subscribe(tell: () => void) {
  listeners.add(tell);
  return () => { listeners.delete(tell); };
}

export const useListening = () => useSyncExternalStore(subscribe, read, () => EMPTY);
/** What was saved when the page opened, so Continue listening stays put while they listen. */
export const useListeningOnArrival = () => useSyncExternalStore(subscribe, () => { read(); return onArrival ?? EMPTY; }, () => EMPTY);

/** "52 min", "1 hr 4 min". */
export function minutes(seconds: number) {
  const total = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(total / 60);
  return hours ? `${hours} hr${total % 60 ? ` ${total % 60} min` : ""}` : `${total} min`;
}
