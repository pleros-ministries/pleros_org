import { useState } from "react";
import { AlertTriangle, CheckCircle2, GraduationCap, RotateCcw, Shield } from "lucide-react";

import { PPC_LEVELS, SECTION_CLASS, SECTION_LABEL_CLASS } from "./student-detail-model";
import type { StudentDetailActions } from "./use-student-detail-actions";

function OverrideLevelControl({ actions }: { actions: StudentDetailActions }) {
  const [level, setLevel] = useState("1");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-zinc-600">Override level:</span>
      <select
        aria-label="Override level"
        value={level}
        onChange={(e) => setLevel(e.target.value)}
        className="h-7 rounded-sm border border-zinc-200 px-2 text-xs outline-none"
      >
        {PPC_LEVELS.map((l) => (
          <option key={l} value={String(l)}>
            Level {l}
          </option>
        ))}
      </select>
      <button
        onClick={() => actions.overrideLevel(Number(level))}
        disabled={actions.isPending}
        className="h-7 rounded-sm bg-[var(--color-brand-blue)] px-3 text-xs font-medium text-white hover:bg-[var(--color-brand-blue-hover)] disabled:opacity-50"
      >
        Set
      </button>
    </div>
  );
}

function ResetProgressControl({ actions }: { actions: StudentDetailActions }) {
  const { confirmReset, setConfirmReset, resetProgress, isPending } = actions;
  return (
    <div className="flex items-center gap-2">
      {!confirmReset ? (
        <button
          onClick={() => setConfirmReset(true)}
          className="flex h-7 items-center gap-1.5 rounded-sm border border-red-200 bg-red-50 px-3 text-xs font-medium text-red-700 hover:bg-red-100"
        >
          <RotateCcw className="size-3" />
          Reset progress
        </button>
      ) : (
        <>
          <span className="flex items-center gap-1 text-xs text-red-600">
            <AlertTriangle className="size-3" />
            This is irreversible.
          </span>
          <button
            onClick={resetProgress}
            disabled={isPending}
            className="h-7 rounded-sm bg-red-600 px-3 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            Confirm reset
          </button>
          <button
            onClick={() => setConfirmReset(false)}
            className="h-7 rounded-sm border border-zinc-200 px-3 text-xs text-zinc-600 hover:bg-zinc-50"
          >
            Cancel
          </button>
        </>
      )}
    </div>
  );
}

type GraduationControlProps = {
  activeLevel: number;
  graduated: boolean;
  actions: StudentDetailActions;
};

function GraduationOverrideControl({ activeLevel, graduated, actions }: GraduationControlProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => actions.graduate(activeLevel)}
        disabled={actions.isPending}
        className="flex h-7 items-center gap-1.5 rounded-sm bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        <GraduationCap className="size-3" />
        Graduate L{activeLevel} (override)
      </button>
      {graduated && (
        <span className="flex items-center gap-1 text-[10px] text-emerald-600">
          <CheckCircle2 className="size-3" />
          Already graduated
        </span>
      )}
    </div>
  );
}

export function AdminControls({ activeLevel, graduated, actions }: GraduationControlProps) {
  return (
    <div className={SECTION_CLASS}>
      <div className="mb-2 flex items-center gap-1.5">
        <Shield className="size-3.5 text-zinc-400" />
        <p className={SECTION_LABEL_CLASS}>Admin controls</p>
      </div>

      <div className="grid gap-3">
        <OverrideLevelControl actions={actions} />
        <ResetProgressControl actions={actions} />
        <GraduationOverrideControl activeLevel={activeLevel} graduated={graduated} actions={actions} />
      </div>
    </div>
  );
}
