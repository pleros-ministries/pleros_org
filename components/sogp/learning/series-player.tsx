"use client";
import { useEffect, useRef } from "react";
import { getImageProps } from "next/image";

import { AdaptiveVideo } from "@/components/media/adaptive-video";
import { classifySogpLessonMediaUrl } from "@/lib/sogp/journey";
import { parseLessonPosition, rawLessonPosition, saveLessonPosition } from "@/lib/sogp/lesson-position";

import styles from "./watch-page.module.css";

/**
 * Plays a video from any of the series, wherever it's kept: Cloudflare (quality follows the connection), a
 * plain file, or YouTube. Ours start where they stopped, kept on this device; YouTube keeps no place.
 */
export function SeriesPlayer({ src, title, cover, portrait, autoPlay }: { src: string; title: string; cover: string; portrait: boolean; autoPlay: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const media = classifySogpLessonMediaUrl(src);
  // Through our own image service: browsers block some of the stills when they come straight from Google.
  const poster = cover ? getImageProps({ src: cover, alt: "", width: 828, height: portrait ? 1472 : 466 }).props.src : undefined;

  // Media events don't bubble, so they're caught on their way down to whichever player is inside.
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let last = 0;
    const of = (event: Event) => event.target instanceof HTMLVideoElement ? event.target : null;
    const start = (event: Event) => { const video = of(event), saved = parseLessonPosition(rawLessonPosition(src)); if (video && saved) video.currentTime = saved.seconds; };
    const keep = (event: Event) => { const video = of(event); if (video) { last = video.currentTime; saveLessonPosition(src, video.currentTime, video.duration); } };
    const tick = (event: Event) => { const video = of(event); if (video && Math.abs(video.currentTime - last) >= 5) keep(event); };
    box.addEventListener("loadedmetadata", start, true);
    box.addEventListener("timeupdate", tick, true);
    box.addEventListener("pause", keep, true);
    return () => { box.removeEventListener("loadedmetadata", start, true); box.removeEventListener("timeupdate", tick, true); box.removeEventListener("pause", keep, true); };
  }, [src]);

  return <div ref={ref} className={styles.player} data-portrait={portrait || undefined}>
    {media.kind === "adaptive" ? <AdaptiveVideo src={media.src} title={title} poster={poster} autoPlay={autoPlay} />
      : media.kind === "embed" ? <iframe src={autoPlay ? `${media.src}${media.src.includes("?") ? "&" : "?"}autoplay=1` : media.src} title={title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      : <video src={media.src} title={title} poster={poster} controls playsInline preload="metadata" autoPlay={autoPlay} />}
  </div>;
}
