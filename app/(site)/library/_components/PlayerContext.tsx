"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import type { Teaching } from "@/lib/db/queries/teachings";
import { teachingTitle } from "@/lib/teaching-title";
import { savePlace, saveSpeed, startFrom, useListening } from "./listening-store";

export const BACK = 15;
export const FORWARD = 30;

type PlayerContextType = {
  currentTrack: Teaching | null;
  isPlaying: boolean;
  /** Asked to play, but no sound yet: still connecting, or waiting for more of the recording. */
  isLoading: boolean;
  /** The recording couldn't be reached. Play tries again from the same place. */
  failed: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  speed: number;
  setFlatList: (list: Teaching[]) => void;
  playTeaching: (teaching: Teaching) => void;
  togglePlay: () => void;
  playNext: () => void;
  playPrev: () => void;
  /** To a point in the teaching, in seconds. */
  seek: (seconds: number) => void;
  /** Back or forward by some seconds. */
  skip: (seconds: number) => void;
  setSpeed: (speed: number) => void;
  setVolume: (v: number) => void;
};

const PlayerCtx = createContext<PlayerContextType | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [currentTrack, setCurrentTrack] = useState<Teaching | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const trackRef = useRef<Teaching | null>(null);
  const { speed } = useListening();
  const savedAt = useRef(0);
  const failedRef = useRef(false);
  const resumeAt = useRef(0);
  const flatListRef = useRef<Teaching[]>([]);

  const setFlatList = useCallback((list: Teaching[]) => {
    flatListRef.current = list;
  }, []);

  const fail = useCallback((value: boolean) => {
    failedRef.current = value;
    setFailed(value);
  }, []);

  const play = useCallback((audio: HTMLAudioElement) => {
    setIsLoading(true);
    // A refusal that isn't a broken recording (another track chosen, or the browser wanting a tap) leaves
    // the player paused and ready; a recording that can't load reports itself through onError.
    audio.play().catch(() => {
      if (audio.paused) setIsLoading(false);
    });
  }, []);

  // Started inside the tap itself: iPhones only allow sound that comes straight from one.
  const start = useCallback((track: Teaching, at?: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    if (trackRef.current && trackRef.current.id !== track.id) savePlace(trackRef.current.id, audio.currentTime, audio.duration);
    const from = at ?? startFrom(track.id);
    trackRef.current = track;
    resumeAt.current = from;
    setCurrentTrack(track);
    setCurrentTime(from);
    setDuration(track.duration ?? 0);
    fail(false);
    audio.src = track.audioUrl;
    // A new recording goes back to the default speed, so the default is theirs too.
    audio.defaultPlaybackRate = speed;
    audio.playbackRate = speed;
    play(audio);
  }, [fail, play, speed]);

  const step = useCallback((by: 1 | -1) => {
    const list = flatListRef.current;
    const index = list.findIndex((t) => t.id === trackRef.current?.id);
    const next = index >= 0 ? list[index + by] : undefined;
    if (next) start(next);
  }, [start]);
  const playNext = useCallback(() => step(1), [step]);
  const playPrev = useCallback(() => step(-1), [step]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    const track = trackRef.current;
    if (!audio || !track) return;
    if (failedRef.current) start(track, audio.currentTime || resumeAt.current);
    else if (audio.paused) play(audio);
    else audio.pause();
  }, [play, start]);

  const playTeaching = useCallback((teaching: Teaching) => {
    if (trackRef.current?.id === teaching.id) togglePlay();
    else start(teaching);
  }, [start, togglePlay]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.min(audio.duration, Math.max(0, seconds));
    setCurrentTime(audio.currentTime);
  }, []);
  const skip = useCallback((seconds: number) => seek((audioRef.current?.currentTime ?? 0) + seconds), [seek]);

  const setSpeed = useCallback((next: number) => {
    saveSpeed(next);
    const audio = audioRef.current;
    if (!audio) return;
    audio.defaultPlaybackRate = next;
    audio.playbackRate = next;
  }, []);

  const keepPlace = useCallback(() => {
    const audio = audioRef.current;
    if (audio && trackRef.current && !failedRef.current) savePlace(trackRef.current.id, audio.currentTime, audio.duration);
    savedAt.current = Date.now();
  }, []);

  useEffect(() => {
    window.addEventListener("pagehide", keepPlace);
    return () => window.removeEventListener("pagehide", keepPlace);
  }, [keepPlace]);

  // The lock screen, headphones and car: name the teaching, and give them the same controls.
  useEffect(() => {
    if (!currentTrack || !("mediaSession" in navigator)) return;
    if ("MediaMetadata" in window) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: teachingTitle(currentTrack.title), artist: "Pleros", album: currentTrack.series,
        artwork: [{ src: "/icon-512", sizes: "512x512", type: "image/png" }],
      });
    }
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", togglePlay],
      ["pause", () => audioRef.current?.pause()],
      ["seekbackward", (details) => skip(-(details.seekOffset ?? BACK))],
      ["seekforward", (details) => skip(details.seekOffset ?? FORWARD)],
      ["seekto", (details) => { if (details.seekTime != null) seek(details.seekTime); }],
    ];
    // Older browsers throw on an action they don't know.
    const set = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => { try { navigator.mediaSession.setActionHandler(action, handler); } catch {} };
    handlers.forEach(([action, handler]) => set(action, handler));
    return () => handlers.forEach(([action]) => set(action, null));
  }, [currentTrack, togglePlay, skip, seek]);

  const tellLockScreen = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !(audio.duration > 0) || !Number.isFinite(audio.duration)) return;
    try { navigator.mediaSession?.setPositionState?.({ duration: audio.duration, position: Math.min(audio.currentTime, audio.duration), playbackRate: audio.playbackRate }); } catch {}
  }, []);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    if (audioRef.current) audioRef.current.volume = v;
  }, []);

  const value = useMemo<PlayerContextType>(
    () => ({ currentTrack, isPlaying, isLoading, failed, currentTime, duration, volume, speed, setFlatList, playTeaching, togglePlay, playNext, playPrev, seek, skip, setSpeed, setVolume }),
    [currentTrack, isPlaying, isLoading, failed, currentTime, duration, volume, speed, setFlatList, playTeaching, togglePlay, playNext, playPrev, seek, skip, setSpeed, setVolume],
  );

  return (
    <PlayerCtx.Provider value={value}>
      <audio
        ref={audioRef}
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPlaying={() => { setIsLoading(false); tellLockScreen(); }}
        onSeeked={tellLockScreen}
        onRateChange={tellLockScreen}
        onWaiting={() => setIsLoading(true)}
        onPause={() => { setIsPlaying(false); setIsLoading(false); keepPlace(); }}
        onTimeUpdate={(event) => {
          // Before the recording is ready it reads 0; keep showing where they stopped.
          if (resumeAt.current > 0) return;
          setCurrentTime(event.currentTarget.currentTime);
          if (Date.now() - savedAt.current > 5000) keepPlace();
        }}
        onLoadedMetadata={(event) => {
          if (resumeAt.current > 0) event.currentTarget.currentTime = resumeAt.current;
          resumeAt.current = 0;
        }}
        onDurationChange={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
        onEnded={() => { keepPlace(); playNext(); }}
        onError={() => { setIsPlaying(false); setIsLoading(false); fail(true); }}
      />
      {children}
    </PlayerCtx.Provider>
  );
}

export function usePlayer(): PlayerContextType {
  const ctx = useContext(PlayerCtx);
  if (!ctx) throw new Error("usePlayer must be inside <PlayerProvider>");
  return ctx;
}
