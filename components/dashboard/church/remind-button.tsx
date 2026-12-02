"use client";

import { useState, useTransition } from "react";
import { BellIcon } from "lucide-react";

import { remindChurchMember } from "@/app/(site)/dashboard/church/actions";
import styles from "@/components/community/discipleship/discipleship-group.module.css";

/** Optimistic (user, 2 December 2026): "Reminded" shows at once; a failure brings the button back with a message. */
export function Remind({ userId, day }: { userId: string; day: string }) {
  const [, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (message) return <span className={`${styles.rowMeta} shrink-0 self-center`}>{message}</span>;
  return <span className="inline-grid shrink-0 justify-items-end self-center">
    <button type="button" className={`${styles.quiet} inline-flex items-center gap-1`}
      onClick={() => {
        setMessage("Reminded"); setError(null);
        start(async () => {
          const result = await remindChurchMember(userId, day).catch(() => ({ ok: false as const, error: "Couldn’t remind. Try again." }));
          if (result.ok) { if (!result.sent) setMessage("Already reminded"); return; }
          setMessage(null); setError(result.error);
        });
      }}><BellIcon className="size-3.5" strokeWidth={2.2} aria-hidden="true" />Remind</button>
    {error ? <span role="alert" className={styles.rowMeta} style={{ color: "#a33131" }}>{error}</span> : null}
  </span>;
}
