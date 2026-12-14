import { describe, expect, test } from "vitest";

import { getPpcNotificationStatus } from "./ppc-notifications";

describe("ppc notification status", () => {
  test("marks email and its events ready when Resend is configured", () => {
    const status = getPpcNotificationStatus({ RESEND_API_KEY: "re_test", EMAIL_FROM: "Pleros <hello@pleros.org>" });
    expect(status.channels.map((channel) => [channel.id, channel.state])).toEqual([["email", "ready"]]);
    expect(status.events.every((event) => event.state === "ready")).toBe(true);
    expect(status.summary).toMatchObject({ ready: 3, warning: 0, blocked: 0 });
  });

  test("names what's missing when email isn't configured", () => {
    const status = getPpcNotificationStatus({});
    expect(status.channels[0]).toMatchObject({ state: "blocked", missing: ["RESEND_API_KEY"] });
    expect(status.events.every((event) => event.state === "blocked")).toBe(true);
    expect(status.summary.headline).toBe("0 ready · 0 warnings · 3 blocked");
  });
});
