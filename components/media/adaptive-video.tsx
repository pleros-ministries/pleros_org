"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A video that changes quality with the connection (user, 27 December 2026). `src` is an HLS playlist
 * listing several sizes: hls.js picks between them, never one bigger than the player; Safari on iPhone
 * plays the playlist itself. `onReady` fires once there's something to show: the video, or why it can't play.
 */
export function AdaptiveVideo({ src, title, poster, className, autoPlay = false, onReady }: { src: string; title: string; /** A still to show until it plays. */ poster?: string; className?: string; autoPlay?: boolean; onReady?: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const fail = () => { setFailed(true); onReady?.(); };
  const latest = useRef(fail);
  useEffect(() => { latest.current = fail; });

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let stop = () => { video.removeAttribute("src"); video.load(); }, gone = false;
    const native = () => { if (video.canPlayType("application/vnd.apple.mpegurl")) video.src = src; else latest.current(); };
    void import("hls.js/light").then(({ default: Hls }) => {
      if (gone) return;
      if (!Hls.isSupported()) return native();
      // Starts at the lightest size, so it plays soon on slow data, then climbs. Half a minute ahead at
      // most, so leaving early doesn't waste someone's data.
      const hls = new Hls({ startLevel: 0, capLevelToPlayerSize: true, maxBufferLength: 30, maxMaxBufferLength: 30 });
      let mended = false;
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !mended) { mended = true; hls.recoverMediaError(); return; }
        latest.current();
      });
      hls.loadSource(src);
      hls.attachMedia(video);
      stop = () => hls.destroy();
    }).catch(() => { if (!gone) native(); });
    return () => { gone = true; stop(); };
  }, [src]);

  if (failed) return <p role="alert" className={className} style={{ display: "grid", placeItems: "center", padding: "0 24px", background: "#10131c", color: "white", textAlign: "center", fontSize: 13, lineHeight: "19px" }}>Couldn’t play this video. Check your connection, then open it again.</p>;
  return <video ref={ref} title={title} poster={poster} className={className} controls autoPlay={autoPlay} playsInline onLoadedData={onReady} onError={() => { if (ref.current?.getAttribute("src")) fail(); }} />;
}
