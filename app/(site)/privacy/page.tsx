import type { Metadata } from "next";

import { PrivacyPageView } from "../../../components/home/privacy-page-view";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How FCC Automation handles information from your Google account.",
};

export default function PrivacyPage() {
  return <PrivacyPageView />;
}
