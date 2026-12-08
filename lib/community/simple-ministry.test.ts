import { describe, expect, it } from "vitest";
import { composeMinistryNote, exactSavedName, matchSavedNames, planRows } from "./simple-ministry";

const contact = (key: string, name: string, phone: string | null = null) => ({ key, name, phone, email: null, note: null });
const saved = [contact("a", "Ada Okafor", "0803"), contact("b", "Grace Adams"), contact("c", "Tunde Bello"), contact("d", "Ada Okafor", "0803")];

describe("matchSavedNames", () => {
  it("puts full word-start matches first and matches names only", () => {
    expect(matchSavedNames(saved, "ada").map(row => row.key)).toEqual(["a", "b"]);
    expect(matchSavedNames(saved, "0803")).toEqual([]);
  });
  it("leaves out people already in another row and shows a name once", () => {
    expect(matchSavedNames(saved, "ada", ["a"]).map(row => row.key)).toEqual(["d", "b"]);
    expect(matchSavedNames(saved, "okafor").length).toBe(1);
  });
});

describe("exactSavedName", () => {
  it("links a typed full name to the saved person", () => {
    expect(exactSavedName(saved, "  tunde   bello ")?.key).toBe("c");
    expect(exactSavedName(saved, "Tunde")).toBeUndefined();
  });
});

describe("planRows", () => {
  it("links, saves or counts each filled row and skips empty ones", () => {
    expect(planRows([{ name: "Ada Okafor", phone: "", savedKey: "a" }, { name: "", phone: "0803" }, { name: "Femi Ade", phone: " 0809 555 0100 " }, { name: "Bisi", phone: "" }])).toEqual([
      { kind: "saved", key: "a", name: "Ada Okafor" },
      { kind: "create", name: "Femi Ade", phone: "0809 555 0100", index: 2 },
      { kind: "nameOnly", name: "Bisi" },
    ]);
  });
});

describe("composeMinistryNote", () => {
  it("keeps the note, then names not saved, then comments", () => {
    expect(composeMinistryNote({ kept: "Good day", nameOnly: ["Bisi", "Kunle"], comments: [{ name: "Ada Okafor", comment: " Wants  prayer " }, { name: "Tunde Bello", comment: "" }] }))
      .toBe("Good day\nAlso: Bisi, Kunle.\nAda Okafor: Wants prayer");
  });
  it("stays within the note limit", () => {
    expect(composeMinistryNote({ kept: "x".repeat(600) }).length).toBe(500);
  });
});
