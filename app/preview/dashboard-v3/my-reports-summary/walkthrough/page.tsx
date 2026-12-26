import { MyReportsWalkthrough } from "./walkthrough";

export const metadata = { title: "My reports by day, week and month, in place", robots: { index: false, follow: false } };

/** The mockup inside today's screens: Community Home, then My reports with Day, Week and Month (user, 26 December 2026). */
export default function MyReportsWalkthroughPreview() {
  return <MyReportsWalkthrough />;
}
