import type { ReactNode } from "react";

/** An underlined text action, as used across the admin community page. */
export function TextButton({
  disabled,
  onClick,
  tone = "text-[var(--color-brand-blue)]",
  children,
}: {
  disabled: boolean;
  onClick: () => void;
  tone?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`${tone} underline underline-offset-2`}
    >
      {children}
    </button>
  );
}

export function AdminSection({
  title,
  gap = "gap-2",
  children,
}: {
  title: ReactNode;
  gap?: "gap-2" | "gap-3";
  children: ReactNode;
}) {
  return (
    <section
      className={`grid ${gap} rounded-sm border border-zinc-200 bg-white p-4`}
    >
      <h2 className="ppc-heading text-sm font-semibold text-zinc-900">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="text-xs text-zinc-500">{children}</p>;
}
