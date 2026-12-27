/**
 * Play in one tap (user, 27 December 2026): a play button opens the teaching's page and starts it there.
 * Only the lesson, listening and watch pages know `play`; anywhere else the link stays as it is.
 */
export function playHref(href: string) {
  if (!/^\/dashboard\/sogp\/(listen|watch|course\/day\/\d+)(\?|$)/.test(href)) return href;
  return `${href}${href.includes("?") ? "&" : "?"}play=1`;
}

/** Takes `play` off the address once it has been acted on, so a reload or a step back stays quiet. */
export function forgetPlay() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("play")) return;
  url.searchParams.delete("play");
  window.history.replaceState(null, "", url);
}
