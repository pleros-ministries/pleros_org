import { StatusBadge } from "@/components/ppc/status-badge";

import { DetailSection } from "./detail-section";
import { threadVariant, type StudentThread } from "./student-detail-model";

export function ThreadList({ threads }: { threads: StudentThread[] }) {
  return (
    <DetailSection label="Q&A threads">
      <div className="grid gap-1">
        {threads.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-2 rounded-sm border border-zinc-100 px-2 py-1.5"
          >
            <span className="flex-1 text-xs text-zinc-700 truncate">{t.subject}</span>
            <span className="text-[10px] text-zinc-400 truncate">{t.lessonTitle}</span>
            <StatusBadge status={t.status} variant={threadVariant(t.status)} />
          </div>
        ))}
      </div>
    </DetailSection>
  );
}
