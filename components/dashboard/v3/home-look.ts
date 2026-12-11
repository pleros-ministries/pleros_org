import { BriefcaseIcon, HandHeartIcon, HeartHandshakeIcon, type LucideIcon } from "lucide-react";

import type { HomeFamily } from "@/lib/dashboard/home-tasks";

/**
 * Each group's colours and icon (Pastor, 11 December 2026, second review): its pill, and the tile carrying
 * each task's number, a tinted tile with the number in the group's colour (user, 12 December 2026: softened
 * from solid tiles with white numbers).
 */
export const FAMILY_LOOK: Record<HomeFamily, { bg: string; fg: string; tile: string; number: string; icon: LucideIcon }> = {
  devotion: { bg: "#e9efff", fg: "#2f5be0", tile: "#e3eaff", number: "#2f5be0", icon: HandHeartIcon },
  ministry: { bg: "#e2f3ea", fg: "#1f7a4d", tile: "#dcf0e4", number: "#1f7a4d", icon: HeartHandshakeIcon },
  assignment: { bg: "#fff1d6", fg: "#8a5300", tile: "#fdecc9", number: "#9a5a00", icon: BriefcaseIcon },
};
