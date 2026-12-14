import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import type { Feedback, StaffRole } from "./staff-management-model";

/** A staff screen panel: an icon and heading, then its contents. */
export function StaffSection({
  icon: Icon,
  title,
  className,
  children,
}: {
  icon: LucideIcon;
  title: string;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <section className={className}>
      <div className="flex items-center gap-2">
        <Icon className="size-4 text-zinc-500" />
        <h3 className="ppc-heading text-sm font-semibold text-zinc-900">{title}</h3>
      </div>
      {children}
    </section>
  );
}

export function FieldCaption({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-500">
      {children}
    </span>
  );
}

export function RoleField({
  value,
  onChange,
}: {
  value: StaffRole;
  onChange: (role: StaffRole) => void;
}) {
  return (
    <label className="grid gap-1">
      <FieldCaption>Role</FieldCaption>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as StaffRole)}
        className="h-8 rounded-sm border border-zinc-300 bg-white px-2.5 text-xs outline-none focus:border-zinc-700"
      >
        <option value="admin">Admin</option>
        <option value="instructor">Instructor</option>
      </select>
    </label>
  );
}

export function FeedbackMessage({ feedback }: { feedback: Feedback | null }) {
  if (!feedback) return null;

  return (
    <div
      className={cn(
        "rounded-sm border px-3 py-2 text-xs",
        feedback.tone === "error"
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-zinc-200 bg-zinc-50 text-zinc-600",
      )}
    >
      <p>{feedback.message}</p>
      {feedback.inviteUrl ? (
        <p className="mt-2 break-all font-mono text-[10px] text-zinc-500">{feedback.inviteUrl}</p>
      ) : null}
    </div>
  );
}

export function SubmitButton({
  icon: Icon,
  disabled,
  children,
}: {
  icon: LucideIcon;
  disabled: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="inline-flex h-8 items-center justify-center gap-1.5 rounded-sm bg-[var(--color-brand-blue)] px-3 text-xs font-semibold text-white hover:bg-[var(--color-brand-blue-hover)] disabled:opacity-50"
    >
      <Icon className="size-3.5" />
      {children}
    </button>
  );
}

/** A bordered list of rows, or one quiet line when it's empty. */
export function StaffList<T>({
  items,
  empty,
  children,
}: {
  items: T[];
  empty: string;
  children: (item: T) => React.ReactNode;
}) {
  return (
    <div className="mt-3 overflow-hidden rounded-sm border border-zinc-100">
      {items.length ? (
        items.map(children)
      ) : (
        <p className="px-3 py-8 text-center text-xs text-zinc-400">{empty}</p>
      )}
    </div>
  );
}

/** A row's name over a quieter second line. */
export function RowTitle({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-xs font-medium text-zinc-900">{title}</p>
      <p className="truncate text-[11px] text-zinc-500">{detail}</p>
    </div>
  );
}
