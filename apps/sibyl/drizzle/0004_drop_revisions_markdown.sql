DROP TABLE "wiki_revisions" CASCADE;--> statement-breakpoint
ALTER TABLE "wiki_images" DROP COLUMN "created_at";--> statement-breakpoint
ALTER TABLE "wiki_page_translations" DROP COLUMN "markdown";--> statement-breakpoint
ALTER TABLE "wiki_page_translations" DROP COLUMN "engine";--> statement-breakpoint
ALTER TABLE "wiki_pages" DROP COLUMN "markdown";