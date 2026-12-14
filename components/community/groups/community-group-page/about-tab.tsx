"use client";

import type { ReactNode } from "react";

import type { GroupDetail } from "@/lib/db/queries/community-groups";

import { GroupEditForm } from "./group-edit-form";
import { card } from "./shared";

/** What the group is for and its facts; the edit form for its owner and admins. */
export function AboutTab({
  detail,
  canEdit,
  editing,
  onEditingChange,
}: {
  detail: GroupDetail;
  canEdit: boolean;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
}) {
  return (
    <section className={`${card} grid gap-3 p-4 text-sm text-[var(--color-community-ink)] sm:p-5`}>
      {editing && canEdit ? (
        <GroupEditForm
          key={detail.id}
          groupId={detail.id}
          initial={{
            name: detail.name,
            description: detail.description,
            privacy: detail.privacy,
          }}
          onDone={() => onEditingChange(false)}
        />
      ) : (
        <AboutDetails
          detail={detail}
          onEdit={canEdit ? () => onEditingChange(true) : null}
        />
      )}
    </section>
  );
}

function AboutDetails({
  detail,
  onEdit,
}: {
  detail: GroupDetail;
  onEdit: (() => void) | null;
}) {
  return (
    <>
      <p>
        {detail.description ||
          "This group has not added a description yet."}
      </p>
      <dl className="grid gap-2 border-t border-[var(--color-community-edge)] pt-3 text-[13px]">
        <Fact label="Privacy" alignRight>
          {detail.privacy === "public"
            ? "Public: anyone in the community can read and join"
            : "Private: only members see discussions; joining needs approval"}
        </Fact>
        <Fact label="Members">{detail.memberCount}</Fact>
        <Fact label="Started">{detail.createdMonth}</Fact>
      </dl>
      {onEdit ? (
        <button
          type="button"
          onClick={onEdit}
          className="w-fit font-medium text-[var(--color-community-blue)] underline underline-offset-4"
        >
          Edit group
        </button>
      ) : null}
    </>
  );
}

function Fact({
  label,
  alignRight = false,
  children,
}: {
  label: string;
  alignRight?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-[var(--color-community-muted)]">{label}</dt>
      <dd className={`${alignRight ? "text-right " : ""}font-medium text-[var(--color-community-ink)]`}>
        {children}
      </dd>
    </div>
  );
}
