-- DRAFT, NOT APPLIED. Needs the user's explicit yes (CLAUDE.md: migrations).
-- Lets a private ministry contact be saved with a name only (Pastor, 6 December 2026:
-- "contact of course being optional"). After applying: number it 0084, add the journal
-- entry, make `phone` nullable in lib/db/schema.ts, drop the phone check in
-- normalisePrivateContact, and save name-only rows as contacts in planRows.
BEGIN;
ALTER TABLE "private_ministry_contacts" ALTER COLUMN "phone" DROP NOT NULL;
ALTER TABLE "private_ministry_contacts" DROP CONSTRAINT "private_ministry_contacts_required_check";
ALTER TABLE "private_ministry_contacts" ADD CONSTRAINT "private_ministry_contacts_required_check"
  CHECK (length(trim("name")) between 2 and 80 and ("phone" is null or length(trim("phone")) between 7 and 30));
COMMIT;
