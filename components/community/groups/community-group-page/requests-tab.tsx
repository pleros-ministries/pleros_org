"use client";

import type { GroupJoinRequestView } from "@/lib/db/queries/community-groups";
import { relativeTime } from "@/lib/community/time";
import { respondToGroupRequest } from "@/app/(site)/dashboard/community/_actions/group-actions";

import { Avatar } from "../../avatar";
import { card, type RunGroupAction } from "./shared";

/** Requests to join a private group, for its managers. */
export function RequestsTab({
  requests,
  pending,
  run,
}: {
  requests: GroupJoinRequestView[];
  pending: boolean;
  run: RunGroupAction;
}) {
  return (
    <section className={`${card} overflow-hidden`}>
      {requests.length === 0 ? (
        <p className="p-4 text-sm text-[var(--color-community-muted)]">
          No one is waiting to join.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--color-community-edge)]">
          {requests.map((request) => (
            <RequestRow
              key={request.memberId}
              request={request}
              pending={pending}
              onRespond={(approve) =>
                run(() =>
                  respondToGroupRequest({
                    memberId: request.memberId,
                    approve,
                  }),
                )
              }
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function RequestRow({
  request,
  pending,
  onRespond,
}: {
  request: GroupJoinRequestView;
  pending: boolean;
  onRespond: (approve: boolean) => void;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
      <span className="flex min-w-0 items-center gap-2.5">
        <Avatar name={request.firstName} size={32} />
        <span className="grid min-w-0">
          <span className="truncate font-medium text-[var(--color-community-ink)]">
            {request.firstName}
          </span>
          <span className="text-xs text-[var(--color-community-muted)]">
            Requested · {relativeTime(request.requestedAt)}
          </span>
        </span>
      </span>
      <span className="flex items-center gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => onRespond(true)}
          className="inline-flex h-8 items-center rounded-full bg-[var(--color-community-blue)] px-3.5 text-xs font-semibold text-white disabled:opacity-60"
        >
          Approve
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => onRespond(false)}
          className="inline-flex h-8 items-center rounded-full border border-[var(--color-community-edge)] bg-white px-3.5 text-xs font-medium text-[var(--color-community-ink)] disabled:opacity-60"
        >
          Decline
        </button>
      </span>
    </li>
  );
}
