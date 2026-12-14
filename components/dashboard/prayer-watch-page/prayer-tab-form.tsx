"use client";

import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import {
  PRAYER_WATCH_SESSIONS,
  PRAYER_WATCH_YOUTUBE_URL,
  type PrayerWatchSessionId,
} from "@/lib/prayer-watch";
import { cn } from "@/lib/utils";

import { hasLoggedSession, type AttendanceRecord } from "./helpers";

function ToggleAttendanceButton({ isUndo }: { isUndo: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant="primary" disabled={pending}>
      {pending ? "Saving..." : isUndo ? "Undo log" : "Log attendance"}
    </Button>
  );
}

function SessionPicker({
  dateKey,
  attendanceRecords,
  selectedSession,
  onSelect,
}: {
  dateKey: string;
  attendanceRecords: AttendanceRecord[];
  selectedSession: PrayerWatchSessionId;
  onSelect: (session: PrayerWatchSessionId) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-1 rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] p-1">
      {PRAYER_WATCH_SESSIONS.map((session) => {
        const logged = hasLoggedSession(attendanceRecords, dateKey, session.id);
        return (
          <button
            key={session.id}
            type="button"
            onClick={() => onSelect(session.id)}
            className={cn(
              "grid min-h-12 content-center rounded-[calc(var(--radius-sm)-2px)] px-2 text-center text-[12px] font-medium",
              selectedSession === session.id
                ? "bg-white text-[var(--color-brand-blue)] shadow-[var(--shadow-sm)]"
                : "text-[var(--color-text-muted)]",
            )}
          >
            <span>{session.label}</span>
            <span className="text-[0.6rem] font-normal">{logged ? "Logged" : session.time}</span>
          </button>
        );
      })}
    </div>
  );
}

function RecordedStreamButton() {
  return (
    <Button
      variant="secondary"
      render={
        // Base UI renders the Button's own label inside this anchor; the anchor names it too.
        <a
          href={PRAYER_WATCH_YOUTUBE_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Pray with recorded stream
        </a>
      }
    >
      Pray with recorded stream
    </Button>
  );
}

export function PrayerTabForm({
  dateKey,
  attendanceRecords,
  selectedSession,
  onSelectSession,
  formAction,
  error,
}: {
  dateKey: string;
  attendanceRecords: AttendanceRecord[];
  selectedSession: PrayerWatchSessionId;
  onSelectSession: (session: PrayerWatchSessionId) => void;
  formAction: (formData: FormData) => void;
  error: string | null;
}) {
  const logged = hasLoggedSession(attendanceRecords, dateKey, selectedSession);

  return (
    <form action={formAction}>
      <input type="hidden" name="date" value={dateKey} />
      <input type="hidden" name="session" value={selectedSession} />
      <input
        type="hidden"
        name="attended"
        value={logged ? "true" : "false"}
      />
      <div className="grid gap-4">
        <SessionPicker
          dateKey={dateKey}
          attendanceRecords={attendanceRecords}
          selectedSession={selectedSession}
          onSelect={onSelectSession}
        />
        <p className="text-[13.5px] leading-[1.45] text-[var(--color-text-muted)]">
          {logged
            ? `You logged the ${selectedSession} Prayer Watch.`
            : `Did you join the ${selectedSession} Prayer Watch live?`}
        </p>
        <DialogFooter>
          <ToggleAttendanceButton isUndo={logged} />
          {!logged ? <RecordedStreamButton /> : null}
        </DialogFooter>
      </div>
      {error ? (
        <p className="mt-2 text-[0.75rem] text-[var(--destructive)]">
          {error}
        </p>
      ) : null}
    </form>
  );
}
