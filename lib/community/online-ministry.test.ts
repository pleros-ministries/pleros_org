import { describe, expect, it } from "vitest";
import { normalisePlatforms, onlineLine } from "./online-ministry";

describe("online ministry", () => {
  it("keeps known places once each, in the list's order", () => {
    expect(normalisePlatforms(["instagram", "whatsapp", "instagram", "myspace", 3])).toEqual(["whatsapp", "instagram"]);
    expect(normalisePlatforms("whatsapp")).toEqual([]);
  });
  it("says where the word was shared", () => {
    expect(onlineLine([])).toBeNull();
    expect(onlineLine(["whatsapp"])).toBe("Shared on WhatsApp");
    expect(onlineLine(["x", "whatsapp", "instagram"])).toBe("Shared on WhatsApp, Instagram and X");
  });
});
