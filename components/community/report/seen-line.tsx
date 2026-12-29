import { CheckIcon } from "lucide-react";
import type { ComponentProps } from "react";

import styles from "./seen-line.module.css";

/** "Seen by Tunde Bakare", the same round tick and line wherever a report says it was seen or sent. */
export function SeenLine({ children, className, ...rest }: ComponentProps<"p">) {
  return <p {...rest} className={`${styles.seen} ${className ?? ""}`}><i aria-hidden="true"><CheckIcon strokeWidth={3} /></i><span>{children}</span></p>;
}
