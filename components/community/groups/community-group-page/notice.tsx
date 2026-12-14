import type { ReactNode } from "react";

import { card } from "./shared";

/** A one-line panel saying why something isn't shown or can't be done. */
export function GroupNotice({ children }: { children: ReactNode }) {
  return (
    <p className={`${card} p-4 text-sm text-[var(--color-community-ink)]`}>
      {children}
    </p>
  );
}
