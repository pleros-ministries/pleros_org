import type { ReactNode } from "react";

import type { PastorSummary } from "@/lib/db/queries/pastor-followups";

export function SectionHeading({
  title,
  description,
}: {
  title: string;
  description?: ReactNode;
}) {
  return (
    <>
      <h2 className="ppc-heading text-sm font-semibold text-zinc-900">{title}</h2>
      {description ? <p className="mt-0.5 text-xs text-zinc-500">{description}</p> : null}
    </>
  );
}

export function AdminSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <AdminSectionFrame>
      <div className="border-b border-zinc-100 px-4 py-3">
        <SectionHeading title={title} description={description} />
      </div>
      {children}
    </AdminSectionFrame>
  );
}

export function AdminSectionFrame({ children }: { children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-sm border border-zinc-200 bg-white">
      {children}
    </section>
  );
}

const bannerTones = {
  notice: "border-b border-emerald-100 bg-emerald-50 px-4 py-3 text-xs text-emerald-700",
  error: "border-b border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-700",
} as const;

export function Banner({
  tone,
  children,
}: {
  tone: keyof typeof bannerTones;
  children: ReactNode;
}) {
  if (!children) return null;
  return (
    <p className={bannerTones[tone]}>{children}</p>
  );
}

export function AdminTable({
  columns,
  emptyText,
  children,
}: {
  columns: string[];
  emptyText: string;
  /** Rendered rows; an empty array shows `emptyText`. */
  children: ReactNode[];
}) {
  return (
    <table className="min-w-full text-left text-xs">
      <thead className="bg-zinc-50 text-zinc-500">
        <tr>
          {columns.map((column) => (
            <th key={column} className="px-4 py-3">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-100">
        {children.length === 0 ? (
          <tr>
            <td colSpan={columns.length} className="px-4 py-10 text-center text-zinc-500">
              {emptyText}
            </td>
          </tr>
        ) : (
          children
        )}
      </tbody>
    </table>
  );
}

export function PersonCell({
  name,
  detail,
}: {
  name: ReactNode;
  detail: ReactNode;
}) {
  return (
    <td className="px-4 py-3">
      {name}
      <p className="mt-0.5 text-[10px] text-zinc-500">{detail}</p>
    </td>
  );
}

export function PastorSelect({
  label,
  value,
  pastors,
  disabled,
  onChange,
}: {
  label: string;
  value: string | null;
  pastors: PastorSummary[];
  disabled: boolean;
  onChange: (pastorUserId: string | null) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value ?? ""}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value || null)}
      className="h-7 rounded-sm border border-zinc-200 bg-white px-2 text-xs"
    >
      <option value="">Unassigned</option>
      {pastors.map((pastor) => (
        <option key={pastor.id} value={pastor.id}>
          {pastor.name}
        </option>
      ))}
    </select>
  );
}
