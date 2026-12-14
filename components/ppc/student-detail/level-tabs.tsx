import { GraduationCap } from "lucide-react";

import { cn } from "@/lib/utils";

import { PPC_LEVELS, type StudentLevelProgress } from "./student-detail-model";

type LevelTabsProps = {
  levelProgress: StudentLevelProgress[];
  activeLevel: number;
  onSelect: (level: number) => void;
};

/** The level tabs scroll sideways on phones rather than wrapping. */
export function LevelTabs({ levelProgress, activeLevel, onSelect }: LevelTabsProps) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-zinc-200">
      {PPC_LEVELS.map((lvl) => {
        const lp = levelProgress.find((l) => l.levelId === lvl);
        return (
          <button
            key={lvl}
            onClick={() => onSelect(lvl)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-xs font-medium transition-colors",
              activeLevel === lvl
                ? "border-[var(--color-brand-blue)] text-zinc-900"
                : "border-transparent text-zinc-400 hover:text-zinc-600",
            )}
          >
            L{lvl}
            {lp?.graduated && <GraduationCap className="size-3 text-emerald-600" />}
          </button>
        );
      })}
    </div>
  );
}
