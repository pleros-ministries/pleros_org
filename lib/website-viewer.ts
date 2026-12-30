/**
 * What the public website remembers on this device: whether someone has opened
 * their dashboard here, and whether they closed the homepage's dashboard card.
 * The public pages are static, so this lives in the browser and is put on
 * <html> before the first paint; CSS picks what shows. It is a display hint
 * only, never proof of being signed in: /dashboard still asks for a login.
 */
export type WebsiteViewer = "visitor" | "member";

export const DASHBOARD_USED_KEY = "pleros.dashboard-used.v1";
export const DASHBOARD_CARD_CLOSED_KEY = "pleros.dashboard-card-closed.v1";

/** Their first name, for "Welcome back, Daniel". Leaves with them at sign-out. */
export const DASHBOARD_NAME_KEY = "pleros.dashboard-name.v1";
const NAME_PROPERTY = "--website-welcome-name";

/** Runs in the root layout, ahead of the page. */
export const websiteViewerScript = `try{var d=document.documentElement,s=localStorage;if(s.getItem("${DASHBOARD_USED_KEY}")==="1")d.dataset.websiteViewer="member";var n=s.getItem("${DASHBOARD_NAME_KEY}");if(n)d.style.setProperty("${NAME_PROPERTY}",JSON.stringify(", "+n));var c=s.getItem("${DASHBOARD_CARD_CLOSED_KEY}");if(c)d.dataset.dashboardCardClosed=c}catch(e){}`;

export function websiteViewer(): WebsiteViewer {
  return document.documentElement.dataset.websiteViewer === "member" ? "member" : "visitor";
}

export function rememberDashboardUsed(name: string) {
  const root = document.documentElement;
  const firstName = name.trim().split(/\s+/)[0] ?? "";
  root.dataset.websiteViewer = "member";
  if (firstName) root.style.setProperty(NAME_PROPERTY, JSON.stringify(`, ${firstName}`));
  else root.style.removeProperty(NAME_PROPERTY);
  try {
    window.localStorage.setItem(DASHBOARD_USED_KEY, "1");
    window.localStorage.setItem(DASHBOARD_NAME_KEY, firstName);
  } catch { /* storage blocked */ }
}

/** On sign-out, so the next person on this device is met as a visitor. */
export function forgetDashboardUsed() {
  delete document.documentElement.dataset.websiteViewer;
  document.documentElement.style.removeProperty(NAME_PROPERTY);
  try {
    window.localStorage.removeItem(DASHBOARD_USED_KEY);
    window.localStorage.removeItem(DASHBOARD_NAME_KEY);
  } catch { /* storage blocked */ }
}

/** Closed for who they are now: a visitor who later joins still gets "Welcome back". */
export function closeDashboardCard() {
  const viewer = websiteViewer();
  document.documentElement.dataset.dashboardCardClosed = viewer;
  try { window.localStorage.setItem(DASHBOARD_CARD_CLOSED_KEY, viewer); } catch { /* storage blocked */ }
}
