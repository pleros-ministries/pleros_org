/**
 * A page left open while Pleros is updated keeps asking for saves the new version no longer knows, and every
 * one fails (user, 27 December 2026: the Podcast sheet blamed the connection). Reloading is the only cure, so
 * say that. Next marks these errors by name.
 */
export const STALE_PAGE = "Pleros was updated while this page was open. Reload it, then try again.";
export const isStalePage = (error: unknown) => error instanceof Error && error.name === "UnrecognizedActionError";
/** What to say when a save throws: reload if the page is out of date, otherwise `message`. */
export const saveFailure = (error: unknown, message: string) => isStalePage(error) ? STALE_PAGE : message;
