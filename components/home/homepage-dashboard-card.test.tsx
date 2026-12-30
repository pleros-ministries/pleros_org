// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import {
  DASHBOARD_CARD_CLOSED_KEY,
  DASHBOARD_USED_KEY,
  forgetDashboardUsed,
  rememberDashboardUsed,
  websiteViewer,
  websiteViewerScript,
} from "@/lib/website-viewer";
import { HomepageDashboardCard } from "./homepage-dashboard-card";
import { SiteDashboardButton } from "./site-dashboard-button";

function reset() {
  window.localStorage.clear();
  delete document.documentElement.dataset.websiteViewer;
  document.documentElement.removeAttribute("style");
  delete document.documentElement.dataset.dashboardCardClosed;
}

/** What a fresh page load does with what the device remembers. */
function reload() {
  delete document.documentElement.dataset.websiteViewer;
  document.documentElement.removeAttribute("style");
  delete document.documentElement.dataset.dashboardCardClosed;
  new Function("localStorage", websiteViewerScript)(window.localStorage);
}

beforeEach(reset);
afterEach(cleanup);

describe("the way into the dashboard from the website", () => {
  test("tells someone new why to have a dashboard before sending them anywhere", () => {
    render(<SiteDashboardButton />);
    const went = fireEvent.click(screen.getByRole("link", { name: "Dashboard" }));
    expect(went).toBe(false);
    expect(screen.getByText("Your dashboard is where you grow")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create your free dashboard" })).toHaveAttribute("href", "/sogp/enrol");
    expect(screen.getByRole("link", { name: "I already have one, log in" })).toHaveAttribute("href", "/dashboard");
  });

  test("never shows the reasons to someone who has used their dashboard here", () => {
    rememberDashboardUsed("Daniel Test");
    render(<SiteDashboardButton />);
    fireEvent.click(screen.getByRole("link", { name: "Dashboard" }));
    expect(screen.queryByText("Your dashboard is where you grow")).not.toBeInTheDocument();
  });

  test("remembers a member across visits until they sign out", () => {
    rememberDashboardUsed("Daniel Test");
    reload();
    expect(websiteViewer()).toBe("member");
    expect(document.documentElement.style.getPropertyValue("--website-welcome-name")).toBe('", Daniel"');
    forgetDashboardUsed();
    reload();
    expect(websiteViewer()).toBe("visitor");
    expect(window.localStorage.getItem(DASHBOARD_USED_KEY)).toBeNull();
    expect(document.documentElement.style.getPropertyValue("--website-welcome-name")).toBe("");
  });

  test("stays closed on the next visit, for who they were when they closed it", () => {
    render(<HomepageDashboardCard />);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(window.localStorage.getItem(DASHBOARD_CARD_CLOSED_KEY)).toBe("visitor");
    reload();
    expect(document.documentElement.dataset.dashboardCardClosed).toBe("visitor");
    rememberDashboardUsed("Daniel Test");
    expect(websiteViewer()).toBe("member");
    expect(document.documentElement.dataset.dashboardCardClosed).not.toBe("member");
  });
});
