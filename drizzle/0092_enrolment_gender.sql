-- Male or female, asked on the sign-up form (user, 30 December 2026). Only adds one column.
-- No existing row changes: anyone who enrolled before stays null.
ALTER TABLE "sogp_enrollments" ADD COLUMN IF NOT EXISTS "gender" text
  CONSTRAINT "sogp_enrollments_gender_check" CHECK ("gender" IN ('male', 'female'));
