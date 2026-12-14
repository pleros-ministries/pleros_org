// Shared test setup. Component tests opt in to a DOM with a first-line
// `// @vitest-environment happy-dom`; everything else stays in Node.
import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";

afterEach(async () => {
  // Testing Library touches the DOM, so only load it where there is one.
  if (typeof document !== "undefined") {
    const { cleanup } = await import("@testing-library/react");
    cleanup();
  }
});
