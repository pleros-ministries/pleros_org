import type { Metadata } from "next";

import { WelcomePackJoinPage } from "@/components/dashboard/welcome-pack-pages";

export const metadata: Metadata = {
  title: "Welcome questions preview",
  robots: { index: false, follow: false },
};

export default function WelcomePackJoinPreviewPage() {
  return <WelcomePackJoinPage surveyCompleted={false} />;
}
