import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Folds open and shut through `grid-template-rows` (0fr → 1fr). */
export function FoldPanel({
  id,
  isCollapsed,
  innerClassName,
  children,
}: {
  id?: string;
  isCollapsed: boolean;
  innerClassName: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-200 ease-out",
        isCollapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
      )}
      aria-hidden={isCollapsed}
    >
      <div
        className={cn(
          innerClassName,
          isCollapsed && "invisible pointer-events-none",
        )}
      >
        {children}
      </div>
    </div>
  );
}
