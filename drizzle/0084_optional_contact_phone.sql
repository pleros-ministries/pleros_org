-- A private ministry contact may be saved with a name only (Pastor, 6 December
-- 2026: "contact of course being optional"). A phone, when given, keeps its rule.
ALTER TABLE "private_ministry_contacts" ALTER COLUMN "phone" DROP NOT NULL;
--> statement-breakpoint
ALTER TABLE "private_ministry_contacts" DROP CONSTRAINT "private_ministry_contacts_required_check";
--> statement-breakpoint
ALTER TABLE "private_ministry_contacts" ADD CONSTRAINT "private_ministry_contacts_required_check" CHECK (length(trim("name")) between 2 and 80 and ("phone" is null or length(trim("phone")) between 7 and 30));
