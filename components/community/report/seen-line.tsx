import { CheckIcon } from "lucide-react";
import type { ReactNode } from "react";

import styles from "./seen-line.module.css";

/** "Seen by Tunde Bakare · 29 December, 7:20 am", the same line wherever a report says it was seen. */
export function SeenLine({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={`${styles.seen} ${className ?? ""}`}><i aria-hidden="true"><CheckIcon strokeWidth={3} /></i><span>{children}</span></p>;
}
