import { LoaderCircleIcon, PauseIcon, PlayIcon } from "lucide-react";

/** Play, pause, or a turning ring while the recording connects. Takes its colour from the button. */
export function PlayGlyph({ playing, loading, className = "size-4" }: { playing: boolean; loading: boolean; className?: string }) {
  if (loading) return <LoaderCircleIcon className={`${className} animate-spin motion-reduce:animate-none`} aria-hidden />;
  if (playing) return <PauseIcon className={`${className} fill-current`} strokeWidth={0} aria-hidden />;
  return <PlayIcon className={`${className} translate-x-px fill-current`} strokeWidth={0} aria-hidden />;
}
