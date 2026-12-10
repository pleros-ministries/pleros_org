/** Each level's art; `wide` is the 3:1 cut that covers wide cards without a seam (Learning's card and Home's). */
export const LEVEL_ART: Record<number, { image: string; wide: string; field: string; ink: string; accent: string }> = {
  1: { image: "my-learning-background-v5.webp", wide: "my-learning-background-v5-wide.webp", field: "#2056d6", ink: "#2056d6", accent: "#d8ff65" },
  2: { image: "my-learning-level-2.webp", wide: "my-learning-level-2-wide.webp", field: "#24704d", ink: "#1d5e40", accent: "#ffd479" },
  3: { image: "my-learning-level-3.webp", wide: "my-learning-level-3-wide.webp", field: "#b84f35", ink: "#a8432c", accent: "#ffe0a3" },
  4: { image: "my-learning-level-4.webp", wide: "my-learning-level-4-wide.webp", field: "#56298a", ink: "#4a2275", accent: "#ffd479" },
};
