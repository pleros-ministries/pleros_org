-- Follow new podcast episodes (user, 27 December 2026): the Lagos day someone began
-- following. Episodes released from that day on are theirs to hear. Empty means they
-- don't follow new episodes, so everyone's saved podcast plan stays as it is.
ALTER TABLE "sogp_learning_preferences" ADD COLUMN IF NOT EXISTS "follows_new_since" date;
