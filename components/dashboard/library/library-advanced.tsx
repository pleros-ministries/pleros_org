import rows from "@/components/dashboard/v3/home-rows.module.css";

import { AdvancedSogpNotify } from "./advanced-sogp-notify";
import styles from "./library-home.module.css";

/**
 * Advanced PPC's own page in Library (Pastor, 12 December 2026). It is PPC 5 (Pastor, 11 December 2026);
 * its recordings are coming soon, so the page says so and offers to tell the person when they're ready.
 */
export function LibraryAdvanced({ registered }: { registered: boolean }) {
  return <div className={styles.page}>
    <h1 className={styles.title}>Advanced PPC</h1>
    <p className={styles.lead}>PPC 5 · for those who’ve finished PPC 1 to 3</p>
    <div className={rows.list} style={{ marginTop: 18 }}><div className={rows.row}><div className={rows.main}><div className={rows.words}>
      <b>Coming soon</b>
      <span>The recordings are being prepared</span>
      <div className={styles.notify}><AdvancedSogpNotify initialRegistered={registered} variant="quiet" /></div>
    </div></div></div></div>
  </div>;
}
