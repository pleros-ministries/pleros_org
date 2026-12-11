import { BriefcaseIcon, HandHeartIcon, HeartHandshakeIcon, type LucideIcon } from "lucide-react";

import type { HomeFamily } from "@/lib/dashboard/home-tasks";

/**
 * Each group's colours and icon (Pastor, 11 December 2026, second review): its pill, and the solid tile
 * carrying each task's number, white on the group's colour (style A, user, 11 December 2026).
 */
export const FAMILY_LOOK: Record<HomeFamily, { bg: string; fg: string; solid: string; icon: LucideIcon }> = {
  devotion: { bg: "#e9efff", fg: "#2f5be0", solid: "#2f5be0", icon: HandHeartIcon },
  ministry: { bg: "#e2f3ea", fg: "#1f7a4d", solid: "#1f7a4d", icon: HeartHandshakeIcon },
  assignment: { bg: "#fff1d6", fg: "#8a5300", solid: "#b86f00", icon: BriefcaseIcon },
};
