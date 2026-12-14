"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * A Drive thumbnail. Google sometimes refuses a burst of them, so a failed one is asked for once more,
 * then left as the tile's quiet grey rather than a broken image.
 */
export function Thumb({ src, sizes }: { src: string; sizes: string }) {
  const [attempt, setAttempt] = useState(0);
  if (attempt > 1) return null;
  return <Image key={attempt} src={attempt ? src.replace(/=w(\d+)$/, (_, width: string) => `=w${Number(width) + 1}`) : src} alt="" fill sizes={sizes} unoptimized
    onError={() => window.setTimeout(() => setAttempt(value => value + 1), attempt ? 0 : 1200)} />;
}
