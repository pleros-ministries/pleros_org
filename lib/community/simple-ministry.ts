/**
 * The simple evangelism and discipleship sheets (Pastor, 6 December 2026: remove
 * the psychological barriers). Each row is a name and one other box. Shared by
 * the sheets and their tests; no server imports.
 */
import { MINISTRY_NOTE_MAX } from "./ministry-report";
import type { MinistryContact } from "./reporting-v3";

/** Saved people whose names match what's typed: names only, every typed word matching a word start first. */
export function matchSavedNames(contacts: readonly MinistryContact[], term: string, taken: readonly string[] = [], limit = 4): MinistryContact[] {
  const words = term.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const seen = new Set<string>();
  return contacts
    .filter(row => !taken.includes(row.key))
    .map(row => {
      const name = row.name.toLowerCase(), parts = name.split(/\s+/);
      const full = words.every(word => parts.some(part => part.startsWith(word)));
      const loose = words.every(word => name.includes(word));
      return { row, rank: full ? 0 : loose ? 1 : 2 };
    })
    .filter(item => item.rank < 2)
    .sort((a, b) => a.rank - b.rank || a.row.name.localeCompare(b.row.name))
    .map(item => item.row)
    // The same person saved twice shows once.
    .filter(row => { const name = row.name.trim().toLowerCase(); if (seen.has(name)) return false; seen.add(name); return true; })
    .slice(0, limit);
}

/** A typed name that is exactly a saved person's name links to them. */
export function exactSavedName(contacts: readonly MinistryContact[], name: string, taken: readonly string[] = []): MinistryContact | undefined {
  const wanted = name.replace(/\s+/g, " ").trim().toLowerCase();
  if (!wanted) return undefined;
  return contacts.find(row => !taken.includes(row.key) && row.name.replace(/\s+/g, " ").trim().toLowerCase() === wanted);
}

export type SimpleRow = { name: string; phone: string; savedKey?: string };
/** What saving does with each filled row: link a saved person, save a new one, or count the name. */
export type RowPlan = { kind: "saved"; key: string; name: string } | { kind: "create"; name: string; phone: string; index: number } | { kind: "nameOnly"; name: string };

export function planRows(rows: readonly SimpleRow[]): RowPlan[] {
  return rows.flatMap((row, index): RowPlan[] => {
    const name = row.name.replace(/\s+/g, " ").trim();
    if (!name) return [];
    if (row.savedKey) return [{ kind: "saved", key: row.savedKey, name }];
    // A saved contact needs a phone number, so a name alone is counted and kept in the note.
    if (row.phone.trim()) return [{ kind: "create", name, phone: row.phone.trim(), index }];
    return [{ kind: "nameOnly", name }];
  });
}

/** The report's note: what the person wrote, then the names not saved and each person's comment, within the limit. */
export function composeMinistryNote({ kept = "", nameOnly = [], comments = [] }: { kept?: string; nameOnly?: readonly string[]; comments?: readonly { name: string; comment: string }[] }): string {
  const lines = [kept.trim()];
  if (nameOnly.length) lines.push(`Also: ${nameOnly.join(", ")}.`);
  for (const { name, comment } of comments) if (comment.trim()) lines.push(`${name}: ${comment.trim().replace(/\s+/g, " ")}`);
  const note = lines.filter(Boolean).join("\n");
  return note.length > MINISTRY_NOTE_MAX ? `${note.slice(0, MINISTRY_NOTE_MAX - 1).trimEnd()}…` : note;
}
