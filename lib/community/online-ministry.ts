/**
 * Online ministry (Pastor, 11 December 2026): "Where did you share the word of God online?"
 * Reported apart from evangelism and discipleship, as the places someone shared on a day.
 * Pure, so the sheet, Home and the tests share it.
 */
export const ONLINE_PLATFORMS: ReadonlyArray<{ key: string; label: string }> = [
  { key: "whatsapp", label: "WhatsApp" },
  { key: "instagram", label: "Instagram" },
  { key: "facebook", label: "Facebook" },
  { key: "x", label: "X" },
  { key: "tiktok", label: "TikTok" },
  { key: "youtube", label: "YouTube" },
  { key: "telegram", label: "Telegram" },
  { key: "other", label: "Other" },
];
const KEYS = new Set(ONLINE_PLATFORMS.map(platform => platform.key));
const LABELS = new Map<string, string>(ONLINE_PLATFORMS.map(platform => [platform.key, platform.label]));

/** Known keys only, once each, in the list's order. */
export function normalisePlatforms(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const chosen = new Set(input.filter((value): value is string => typeof value === "string" && KEYS.has(value)));
  return ONLINE_PLATFORMS.map(platform => platform.key).filter(key => chosen.has(key));
}

/** "Shared on WhatsApp and Instagram", "Shared on WhatsApp, Instagram and X". */
export function onlineLine(platforms: readonly string[]) {
  const labels = normalisePlatforms([...platforms]).flatMap(key => { const label = LABELS.get(key); return label ? [label] : []; });
  if (!labels.length) return null;
  return `Shared on ${labels.length === 1 ? labels[0] : `${labels.slice(0, -1).join(", ")} and ${labels.at(-1)}`}`;
}
