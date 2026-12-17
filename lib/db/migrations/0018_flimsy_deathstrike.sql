CREATE TABLE IF NOT EXISTS "TafsirEntry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" varchar(50) NOT NULL,
	"surahNumber" integer NOT NULL,
	"fromAyah" integer NOT NULL,
	"toAyah" integer NOT NULL,
	"blocks" jsonb NOT NULL,
	"wordCount" integer NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "idx_tafsir_source_passage" ON "TafsirEntry" USING btree ("source","surahNumber","fromAyah");