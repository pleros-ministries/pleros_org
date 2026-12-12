"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon } from "lucide-react";

import { togglePrayerWatchAttendanceAction } from "@/app/_actions/prayer-watch-actions";
import rows from "./home-rows.module.css";

const WATCHES = [{ id: "morning", label: "Morning", time: "5:30 am" }, { id: "afternoon", label: "Afternoon", time: "12:30 pm" }, { id: "evening", label: "Evening", time: "8:30 pm" }];

/**
 * The three watches, each ticked as it's tapped, on You Home and My reports (Pastor, 11 December 2026); shown at once, rolled back with a message.
 * Keyed by what the server holds, so fresh data starts it afresh.
 */
export function Watches({ dateKey, kept, onChange, onError }: { dateKey: string; kept: string[]; onChange: (kept: string[]) => void; onError: (message: string) => void }) {
  const router = useRouter();
  const [on, setOn] = useState(() => new Set(kept));
  const current = useRef(on);
  const [, start] = useTransition();
  const set = (next: Set<string>) => { current.current = next; setOn(next); onChange([...next]); };
  function toggle(id: string) {
    const was = current.current.has(id);
    const next = new Set(current.current); if (was) next.delete(id); else next.add(id);
    set(next);
    start(async () => {
      const form = new FormData();
      form.set("date", dateKey); form.set("session", id); form.set("attended", String(was));
      const result = await togglePrayerWatchAttendanceAction({ error: null }, form).catch(() => ({ error: "That couldn’t be saved. Check your connection and try again." }));
      if (result.error) {
        const back = new Set(current.current); if (was) back.add(id); else back.delete(id);
        set(back); onError(result.error); return;
      }
      router.refresh();
    });
  }
  // The three watches side by side, each one tap (user, 11 December 2026): its tick over its name and time.
  return <li className={rows.watches}>{WATCHES.map(watch => {
    const ticked = on.has(watch.id);
    return <button key={watch.id} type="button" className={rows.watch} aria-pressed={ticked} aria-label={ticked ? `${watch.label} kept` : `Tick ${watch.label}`} onClick={() => toggle(watch.id)}>
      <i aria-hidden="true">{ticked ? <CheckIcon strokeWidth={3} /> : null}</i><b>{watch.label}</b><small>{watch.time}</small>
    </button>;
  })}</li>;
}
