import DOMPurify from "isomorphic-dompurify";

/**
 * Cleans HTML written in the content editor (lesson notes, response prompts,
 * marking guides) before it is rendered: formatting, links and images stay;
 * scripts, event handlers, iframes, forms and styles go. Works on the server
 * render and in the browser.
 */
export function safeHtml(html: string | null | undefined): string {
  if (!html) return "";
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select", "iframe", "object", "embed"],
    FORBID_ATTR: ["style"],
  });
}
