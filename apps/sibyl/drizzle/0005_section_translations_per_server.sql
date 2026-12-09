ALTER TABLE "wiki_section_translations" ADD COLUMN "server" text DEFAULT 'bisquite' NOT NULL;--> statement-breakpoint
ALTER TABLE "wiki_section_translations" DROP CONSTRAINT "wiki_section_translations_section_locale_pk";--> statement-breakpoint
ALTER TABLE "wiki_section_translations" ADD CONSTRAINT "wiki_section_translations_server_section_locale_pk" PRIMARY KEY("server","section","locale");
