"use client";
import { useId } from "react";

import styles from "./podcast-sheet.module.css";

/** How many a day, asked as a question with its answers listed under it (user, 27 December 2026; it was a 1 | 2 switch). */
export function PaceChoice({ noun, value, onChange }: { noun: "episode" | "video"; value: 1 | 2; onChange: (value: 1 | 2) => void }) {
  const name = useId();
  return <fieldset className={styles.pace}>
    <legend>How many {noun}s a day?</legend>
    {([1, 2] as const).map(count => <label key={count}><input type="radio" name={name} value={count} checked={value === count} onChange={() => onChange(count)} />{count} {noun}{count > 1 ? "s" : ""}</label>)}
  </fieldset>;
}
