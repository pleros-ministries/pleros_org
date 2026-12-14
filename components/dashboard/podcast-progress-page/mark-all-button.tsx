"use client";

import { useFormStatus } from "react-dom";

import styles from "../podcast.module.css";
import { markAllLabel } from "./helpers";

export function MarkAllAsListenedButton({
  allEpisodesListened,
  disabled,
}: {
  allEpisodesListened: boolean;
  disabled: boolean;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={styles.btn}
      data-small=""
    >
      {pending ? "Saving..." : markAllLabel(allEpisodesListened)}
    </button>
  );
}
