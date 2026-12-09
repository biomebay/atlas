CREATE TABLE "wiki_page_redirects" (
	"server" text DEFAULT 'bisquite' NOT NULL,
	"from_slug" text NOT NULL,
	"to_slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wiki_page_redirects_server_from_slug_pk" PRIMARY KEY("server","from_slug")
);
--> statement-breakpoint
CREATE TABLE "wiki_page_revisions" (
	"id" serial PRIMARY KEY NOT NULL,
	"server" text DEFAULT 'bisquite' NOT NULL,
	"slug" text NOT NULL,
	"version" integer NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"markdown" text DEFAULT '' NOT NULL,
	"html" text DEFAULT '' NOT NULL,
	"content_hash" text DEFAULT '' NOT NULL,
	"author" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "wiki_pages" ADD COLUMN "markdown" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "wiki_pages" ADD COLUMN "content_hash" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "wiki_pages" ADD COLUMN "version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "wiki_page_revisions" ADD CONSTRAINT "wiki_page_revisions_server_slug_wiki_pages_server_slug_fk" FOREIGN KEY ("server","slug") REFERENCES "public"."wiki_pages"("server","slug") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "wiki_page_revisions_page_idx" ON "wiki_page_revisions" USING btree ("server","slug","created_at");