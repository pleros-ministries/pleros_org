import type { ReactNode } from "react";

import { SECTION_CLASS, SECTION_LABEL_CLASS } from "./student-detail-model";

/** A white panel with a small uppercase label over its contents. */
export function DetailSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={SECTION_CLASS}>
      <p className={`mb-2 ${SECTION_LABEL_CLASS}`}>{label}</p>
      {children}
    </div>
  );
}
