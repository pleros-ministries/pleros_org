import { describe, expect, test } from "vitest";

import { safeHtml } from "./safe-html";

describe("safeHtml", () => {
  test("keeps ordinary formatting, lists and links", () => {
    const html = '<h2>Read</h2><p>Ephesians <strong>2</strong> and <em>3</em></p><ul><li>One</li></ul><a href="https://pleros.org/sogp">Open</a>';
    expect(safeHtml(html)).toBe(html);
  });

  test("removes scripts, event handlers and javascript links", () => {
    const out = safeHtml('<p onclick="steal()">Hi</p><script>alert(1)</script><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">x</a>');
    expect(out).not.toMatch(/script|onclick|onerror|javascript:/i);
    expect(out).toContain("<p>Hi</p>");
  });

  test("removes iframes, forms and inline styles", () => {
    const out = safeHtml('<iframe src="https://evil.example"></iframe><form action="/x"><input name="p"></form><p style="position:fixed">Text</p>');
    expect(out).toBe("<p>Text</p>");
  });

  test("returns an empty string for nothing", () => {
    expect(safeHtml(null)).toBe("");
    expect(safeHtml(undefined)).toBe("");
    expect(safeHtml("")).toBe("");
  });
});
