import { setSogpListenedAction } from "@/app/_actions/sogp-learning-actions";
import type { TeachingMark } from "@/lib/dashboard/home";
import { saveFailure } from "@/lib/stale-page";

const FAILED = "Couldn’t save that. Check your connection and try again.";

/**
 * Saves a teaching ticked as heard, or unticked, from You Home or Learning: a Doctrinal day through its
 * progress route, episodes one after another, each at the plan's latest revision. Never throws.
 */
export async function saveHeard(mark: TeachingMark, listened: boolean, latestRevision = 0): Promise<{ error: string | null; revision: number }> {
  let revision = mark.kind === "plan" ? Math.max(mark.revision, latestRevision) : latestRevision;
  try {
    if (mark.kind === "day") {
      const response = await fetch(`/api/sogp/course/day/${mark.dayNumber}/progress`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ signal: "audio", done: listened }) });
      return { error: response.ok ? null : FAILED, revision };
    }
    for (const episodeGuid of mark.guids) {
      const result = await setSogpListenedAction({ episodeGuid, listened, expectedRevision: revision });
      if (!result.ok) return { error: result.error, revision };
      revision = result.value.revision;
    }
    return { error: null, revision };
  } catch (cause) { return { error: saveFailure(cause, FAILED), revision }; }
}
