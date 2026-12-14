"use client";

import { useState, type ReactNode } from "react";
import { setLeaderSharesPhoneAction } from "@/app/(site)/dashboard/sogp/discipleship/_actions";
import { useDiscipleshipAction } from "../discipleship-check-ins";

type DiscipleshipAction = ReturnType<typeof useDiscipleshipAction>;

/** A quiet button that asks before it runs a discipleship action. */
export function ConfirmActionButton({
  action,
  question,
  run,
  className,
  children,
}: {
  action: DiscipleshipAction;
  question: string;
  run: () => ReturnType<typeof setLeaderSharesPhoneAction>;
  className: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={action.pending}
      onClick={() => {
        if (window.confirm(question)) {
          action.run(run);
        }
      }}
      className={className}
    >
      {children}
    </button>
  );
}

export function ActionError({ error }: { error: string | null }) {
  return error ? (
    <p role="alert" className="text-xs text-red-700">
      {error}
    </p>
  ) : null;
}

/** A WhatsApp consent checkbox that changes at once and rolls back with a message. */
export function SharePhoneToggle({
  id,
  label,
  initial,
  preview,
  onChange,
}: {
  id: string;
  label: string;
  initial: boolean;
  preview: boolean;
  onChange: (value: boolean) => ReturnType<typeof setLeaderSharesPhoneAction>;
}) {
  const [checked, setChecked] = useState(initial);
  const { pending, error, run } = useDiscipleshipAction(preview);

  return (
    <span className="grid gap-1">
      <label htmlFor={id} className="flex items-center gap-2 text-xs text-zinc-700">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={pending}
          onChange={(event) => {
            const next = event.target.checked;
            setChecked(next);
            run(() => onChange(next), undefined, () => setChecked(!next));
          }}
          className="size-4 accent-[var(--color-brand-blue)]"
        />
        {label}
      </label>
      {error ? (
        <span role="alert" className="text-[0.7rem] text-red-700">
          {error}
        </span>
      ) : null}
    </span>
  );
}
