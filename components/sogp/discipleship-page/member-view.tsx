"use client";

import { DisciplerSection } from "./discipler-section";
import type { MyDiscipler, OwnEpisodeQuestion } from "./shared";

/** The group the viewer belongs to as a learner, or how to join one. */
export function MemberView({
  discipler,
  preview,
  ownEpisodeQuestions,
}: {
  discipler: MyDiscipler | null;
  preview: boolean;
  ownEpisodeQuestions: OwnEpisodeQuestion[];
}) {
  return (
    <div className="grid gap-4 lg:col-span-2 lg:max-w-2xl">
      {discipler ? (
        <DisciplerSection discipler={discipler} preview={preview} ownEpisodeQuestions={ownEpisodeQuestions} />
      ) : (
        <p className="rounded-sm border border-zinc-200 bg-white p-4 text-xs leading-[1.5] text-(--color-text-muted)">
          You haven&apos;t joined a discipleship group yet. When someone shares their invite
          link with you, open it to join their group. You can belong to one group at a time.
        </p>
      )}
    </div>
  );
}
