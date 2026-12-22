import { defineConfig } from 'drizzle-kit';

/** Generate `drizzle/` migrations from `lib/db/schema.ts`; applied on app start. */
export default defineConfig({
  dialect: 'postgresql',
  schema: './lib/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL || process.env.WIKI_DATABASE_URL || '',
  },
  migrations: {
    schema: 'public',
    table: 'wiki_migrations',
  },
  strict: true,
  verbose: true,
});
