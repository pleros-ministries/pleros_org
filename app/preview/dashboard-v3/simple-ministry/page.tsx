import { dashboardFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { SimpleMinistryMockup } from "./mockup";

export const metadata = { title: "Simpler ministry reports preview", robots: { index: false, follow: false } };

/** Mockup (Pastor, 6 December 2026): evangelism and discipleship drop to a name and one more box, to lower the barrier to reporting. */
export default function SimpleMinistryPreview() {
  return <div className={`${dashboardFont.className} ${styles.root}`} data-dashboard-v3>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <SimpleMinistryMockup />
  </div>;
}
