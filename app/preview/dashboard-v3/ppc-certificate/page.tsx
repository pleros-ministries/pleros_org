import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { PpcCertificateMockup } from "./mockup";

export const metadata = { title: "PPC certificate preview", robots: { index: false, follow: false } };

/** Mockup (Pastor, 6 December 2026): the certificate is only about the PPC levels. */
export default function PpcCertificatePreview() {
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <PpcCertificateMockup />
  </div>;
}
