import { expect, test } from "vitest";

import nextConfig from "../../next.config";

test("caches the versioned self-hosted SOGP video assets", async () => {
  const rules = await nextConfig.headers!();
  const immutable = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];

  expect(rules).toEqual([
    { source: "/site/sogp/sogp-welcome-WaXgk9zqi78.mp4", headers: immutable },
    { source: "/site/sogp/sogp-welcome-WaXgk9zqi78.jpg", headers: immutable },
    { source: "/site/sogp/sogp-welcome-square-20260831.mp4", headers: immutable },
    { source: "/site/sogp/sogp-welcome-square-20260831.jpg", headers: immutable },
  ]);
});
