"use client";

import { useState } from "react";

import { updateCommunityGroup } from "@/app/(site)/dashboard/community/_actions/group-actions";

import { GroupFormFields, type GroupFormValues } from "../group-form";
import { useGroupAction } from "../use-group-action";

/** Rename, describe or change a group's privacy; closes once saved. */
export function GroupEditForm({
  groupId,
  initial,
  onDone,
}: {
  groupId: number;
  initial: GroupFormValues;
  onDone: () => void;
}) {
  const [values, setValues] = useState<GroupFormValues>(initial);
  const { run, pending, error } = useGroupAction();

  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => updateCommunityGroup({ groupId, ...values }), onDone);
      }}
    >
      <GroupFormFields values={values} onChange={setValues} />
      {error ? (
        <p role="alert" className="text-[13px] text-red-700">
          {error}
        </p>
      ) : null}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-8 items-center rounded-[10px] bg-[var(--color-community-blue)] px-3.5 text-[13px] font-semibold text-white disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="text-sm text-[var(--color-community-muted)] hover:underline"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
