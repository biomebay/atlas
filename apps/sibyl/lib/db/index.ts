import path from 'node:path';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import * as schema from '@/lib/db/schema';
import { backfillContent } from '@/lib/db/backfill';
import { getServerEnv } from '@/lib/env/server';

export type Database = NodePgDatabase<typeof schema>;

type Global = typeof globalThis & {
  __wikiPool?: pg.Pool;
  __wikiDb?: Database;
  __wikiReady?: Promise<void>;
};

/**
 * Connection settings come from DATABASE_URL, or from the standard PG* variables
 * (PGHOST/PGPORT/PGUSER/PGPASSWORD/PGDATABASE) when the password cannot be put
 * into a URI without escaping. Both come validated from `lib/env/server`.
 */
export function connectionConfig(): pg.PoolConfig {
  return getServerEnv().database;
}

export function getPool() {
  const g = globalThis as Global;
  if (g.__wikiPool) return g.__wikiPool;

  const pool = new pg.Pool({
    ...connectionConfig(),
    max: getServerEnv().poolMax,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    application_name: 'sibyl',
  });

  g.__wikiPool = pool;
  return pool;
}

export function getDb(): Database {
  const g = globalThis as Global;
  if (g.__wikiDb) return g.__wikiDb;

  const db = drizzle(getPool(), { schema });
  g.__wikiDb = db;
  return db;
}

/**
 * Migrations from `drizzle/` are applied once per process, so a fresh database
 * needs no manual step and a running container picks up new migrations on deploy.
 * An advisory lock keeps two replicas from migrating at the same time.
 */
async function runMigrations(db: Database) {
  const client = await getPool().connect();
  const lock = 'wiki_migrations';

  try {
    await client.query('select pg_advisory_lock(hashtext($1))', [lock]);
    await migrate(db, {
      migrationsFolder: getServerEnv().migrationsDir ?? path.join(process.cwd(), 'drizzle'),
      migrationsSchema: 'public',
      migrationsTable: 'wiki_migrations',
    });
  } finally {
    await client
      .query('select pg_advisory_unlock(hashtext($1))', [lock])
      .catch(() => undefined);
    client.release();
  }
}

export async function database(): Promise<Database> {
  const g = globalThis as Global;
  const db = getDb();

  if (!g.__wikiReady) {
    g.__wikiReady = (async () => {
      await runMigrations(db);
      try {
        await backfillContent(db);
      } catch (error) {
        console.warn(
          '[sibyl] content backfill failed, pages keep the previous hash and markdown:',
          error instanceof Error ? error.message : error,
        );
      }
    })().catch((error) => {
      g.__wikiReady = undefined;
      throw error;
    });
  }

  await g.__wikiReady;
  return db;
}
