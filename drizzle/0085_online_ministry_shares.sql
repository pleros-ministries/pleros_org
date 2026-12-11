-- Online ministry (Pastor, 11 December 2026): where someone shared the word online
-- on a day, reported apart from evangelism and discipleship. One row per person per
-- day; the platforms are keys from ONLINE_PLATFORMS in lib/community/online-ministry.ts.
CREATE TABLE "online_ministry_shares" (
	"user_id" text NOT NULL REFERENCES "users"("id") ON DELETE cascade,
	"share_date" date NOT NULL,
	"platforms" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "online_ministry_shares_pkey" PRIMARY KEY ("user_id", "share_date"),
	CONSTRAINT "online_ministry_shares_platforms_check" CHECK (cardinality("platforms") between 1 and 12)
);
--> statement-breakpoint
CREATE INDEX "online_ministry_shares_date_idx" ON "online_ministry_shares" ("share_date", "user_id");
