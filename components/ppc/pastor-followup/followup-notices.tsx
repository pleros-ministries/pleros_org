"use client";

export type Notice = { isError: boolean; text: string };

export function FollowupNotices({
  fullnessError,
  moveNotice,
}: {
  fullnessError: string | null;
  moveNotice: Notice | null;
}) {
  return (
    <>
      {fullnessError ? (
        <p role="alert" className="border-b border-rose-100 bg-rose-50 px-4 py-2 text-xs text-rose-700">
          {fullnessError}
        </p>
      ) : null}

      {moveNotice ? (
        <p
          role={moveNotice.isError ? "alert" : "status"}
          className={`border-b px-4 py-2 text-xs ${
            moveNotice.isError
              ? "border-rose-100 bg-rose-50 text-rose-700"
              : "border-emerald-100 bg-emerald-50 text-emerald-700"
          }`}
        >
          {moveNotice.text}
        </p>
      ) : null}
    </>
  );
}
